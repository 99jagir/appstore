require("dotenv").config();

const { randomInt, randomUUID, createHash, createHmac, timingSafeEqual } = require("node:crypto");
const dns = require("node:dns/promises");
const { applicationDefault, cert, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const express = require("express");
const nodemailer = require("nodemailer");

const requiredEnvironment = [
  "FIREBASE_PROJECT_ID",
  "GMAIL_SMTP_USER",
  "GMAIL_SMTP_APP_PASSWORD",
  "EMAIL_OTP_PEPPER",
  "ALLOWED_ORIGINS",
];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]?.trim());
if (missingEnvironment.length) {
  throw new Error(`Missing required environment variables: ${missingEnvironment.join(", ")}`);
}

let firebaseOptions = { projectId: process.env.FIREBASE_PROJECT_ID.trim() };
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
  try {
    firebaseOptions.credential = cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service-account JSON.");
  }
} else {
  firebaseOptions.credential = applicationDefault();
}

initializeApp(firebaseOptions);

const db = getFirestore();
const auth = getAuth();
const app = express();
const allowedOrigins = new Set(
  process.env.ALLOWED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const IP_RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_EMAILS_PER_IP_WINDOW = 10;
const MAX_OTP_ATTEMPTS = 5;
const EMAIL_MX_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_EMAIL_MX_CACHE_ENTRIES = 1000;
const emailMxCache = new Map();

const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? "0");
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error("TRUST_PROXY_HOPS must be a non-negative integer.");
}
app.set("trust proxy", trustProxyHops);
app.use(express.json({ limit: "4kb" }));

app.get("/health", (_request, response) => {
  response.json({ ok: true });
});

app.use((request, response, next) => {
  const origin = request.get("origin");
  if (!origin || !allowedOrigins.has(origin)) {
    response.status(403).json({ error: "This storefront origin is not allowed." });
    return;
  }

  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Vary", "Origin");
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  if (request.method === "OPTIONS") {
    response.sendStatus(204);
    return;
  }
  next();
});

function apiError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function asyncRoute(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

async function verifyEnabledAdmin(request) {
  const authorization = request.get("authorization") ?? "";
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!tokenMatch) throw apiError(401, "Sign in with an authorized admin account.");

  let decodedToken;
  try {
    decodedToken = await auth.verifyIdToken(tokenMatch[1], true);
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
    if (typeof code === "string" && code.startsWith("auth/")) {
      throw apiError(401, "Your admin session is invalid or expired. Sign in again.");
    }
    throw error;
  }

  const adminDocument = await db.collection("admins").doc(decodedToken.uid).get();
  if (!adminDocument.exists || adminDocument.data()?.enabled !== true) {
    throw apiError(403, "Admin access is required for customer deletion.");
  }
  return decodedToken.uid;
}

async function deleteCustomerDocuments(collectionName, uid) {
  let deletedCount = 0;
  while (true) {
    const snapshot = await db
      .collection(collectionName)
      .where("customerId", "==", uid)
      .limit(450)
      .get();
    if (snapshot.empty) return deletedCount;

    const batch = db.batch();
    snapshot.docs.forEach((order) => batch.delete(order.ref));
    await batch.commit();
    deletedCount += snapshot.size;
  }
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const domain = email.split("@")[1] ?? "";
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return null;
  const labels = domain.split(".");
  if (
    labels.length < 2 ||
    !labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
    !/^[a-z]{2,63}$/.test(labels[labels.length - 1])
  ) {
    return null;
  }
  return email;
}

function emailDomainSuggestion(value) {
  const email = normalizeEmail(value);
  if (!email) return null;
  const suggestions = {
    "gma.com": "gmail.com",
    "gmai.com": "gmail.com",
    "gmial.com": "gmail.com",
    "gmail.co": "gmail.com",
    "gmail.con": "gmail.com",
    "gamil.com": "gmail.com",
    "hotnail.com": "hotmail.com",
    "hotmai.com": "hotmail.com",
    "outlok.com": "outlook.com",
    "outloo.com": "outlook.com",
    "yahooo.com": "yahoo.com",
    "yaho.com": "yahoo.com",
  };
  const [localPart, domain] = email.split("@");
  if (["gmail.com", "hotmail.com", "outlook.com", "yahoo.com"].includes(domain)) {
    return null;
  }
  if (suggestions[domain]) return `${localPart}@${suggestions[domain]}`;

  const providers = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com"];
  const closest = providers
    .map((provider) => ({ provider, distance: editDistance(domain, provider) }))
    .sort((left, right) => left.distance - right.distance)[0];
  return closest && closest.distance <= 2 ? `${localPart}@${closest.provider}` : null;
}

async function ensureEmailDomainCanReceiveMail(email) {
  const domain = email.split("@")[1];
  const now = Date.now();
  const cached = emailMxCache.get(domain);
  let canReceiveMail;

  if (cached && cached.expiresAt > now) {
    canReceiveMail = cached.canReceiveMail;
  } else {
    try {
      const records = await dns.resolveMx(domain);
      canReceiveMail = records.some(
        (record) => record.exchange && record.exchange !== ".",
      );
    } catch (error) {
      if (error.code === "ENODATA" || error.code === "ENOTFOUND") {
        canReceiveMail = false;
      } else {
        throw apiError(503, "Could not verify this email domain right now. Please try again.");
      }
    }

    if (emailMxCache.size >= MAX_EMAIL_MX_CACHE_ENTRIES) {
      const oldestDomain = emailMxCache.keys().next().value;
      if (oldestDomain) emailMxCache.delete(oldestDomain);
    }
    emailMxCache.set(domain, {
      canReceiveMail,
      expiresAt: now + EMAIL_MX_CACHE_TTL_MS,
    });
  }

  if (!canReceiveMail) {
    throw apiError(
      400,
      "This email domain cannot receive verification messages. Check the email address and try again.",
    );
  }
}

function editDistance(left, right) {
  const rows = Array.from({ length: left.length + 1 }, () => []);
  for (let row = 0; row <= left.length; row++) rows[row][0] = row;
  for (let column = 0; column <= right.length; column++) rows[0][column] = column;
  for (let row = 1; row <= left.length; row++) {
    for (let column = 1; column <= right.length; column++) {
      rows[row][column] = Math.min(
        rows[row - 1][column] + 1,
        rows[row][column - 1] + 1,
        rows[row - 1][column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
    }
  }
  return rows[left.length][right.length];
}

async function hasCustomerProfile(email) {
  try {
    const user = await auth.getUserByEmail(email);
    const profile = await db.collection("users").doc(user.uid).get();
    return profile.exists;
  } catch (error) {
    if (error.code === "auth/user-not-found") return false;
    throw error;
  }
}

function documentId(value) {
  return createHash("sha256").update(value).digest("hex");
}

function hashOtp(email, code) {
  return createHmac("sha256", process.env.EMAIL_OTP_PEPPER).update(`${email}:${code}`).digest();
}

function matchesOtp(email, code, storedHash) {
  if (typeof storedHash !== "string") return false;
  const candidate = hashOtp(email, code);
  const stored = Buffer.from(storedHash, "hex");
  return stored.length === candidate.length && timingSafeEqual(stored, candidate);
}

async function reserveIpSend(ip, now) {
  if (!ip) return;
  const ref = db.collection("emailOtpRateLimits").doc(documentId(ip));
  const result = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const current = snapshot.data();
    const windowStart = current?.windowStart?.toMillis() ?? 0;
    if (now - windowStart >= IP_RATE_WINDOW_MS) {
      transaction.set(ref, {
        windowStart: Timestamp.fromMillis(now),
        count: 1,
      });
      return "allowed";
    }
    if ((current?.count ?? 0) >= MAX_EMAILS_PER_IP_WINDOW) return "limited";
    transaction.update(ref, { count: current.count + 1 });
    return "allowed";
  });
  if (result === "limited") {
    throw apiError(429, "Too many verification requests. Try again later.");
  }
}

async function removeChallengeIfCurrent(ref, challengeId) {
  await db.runTransaction(async (transaction) => {
    const current = await transaction.get(ref);
    if (current.data()?.challengeId === challengeId) transaction.delete(ref);
  });
}

app.post(
  "/api/otp/send",
  asyncRoute(async (request, response) => {
    const email = normalizeEmail(request.body?.email);
    const intent = request.body?.intent ?? "signup";
    if (!email) throw apiError(400, "Enter a valid email address.");
    const suggestion = emailDomainSuggestion(email);
    if (suggestion) {
      throw apiError(400, `Did you mean ${suggestion}? Please correct the email address.`);
    }
    if (!["signup", "signin", "checkout"].includes(intent)) {
      throw apiError(400, "The account verification request is invalid.");
    }
    if (intent === "signup" && (await hasCustomerProfile(email))) {
      throw apiError(409, "An account with this email already exists. Please sign in.");
    }
    if (intent === "signin" && !(await hasCustomerProfile(email))) {
      throw apiError(404, "This email is not registered. Please register first.");
    }

    const now = Date.now();
    await reserveIpSend(request.ip, now);
    await ensureEmailDomainCanReceiveMail(email);
    const code = String(randomInt(0, 1000000)).padStart(6, "0");
    const challengeId = randomUUID();
    const challengeRef = db.collection("emailOtpChallenges").doc(documentId(email));
    const reserveResult = await db.runTransaction(async (transaction) => {
      const current = await transaction.get(challengeRef);
      if (current.data()?.resendAfter?.toMillis() > now) return "cooldown";
      transaction.set(challengeRef, {
        challengeId,
        codeHash: hashOtp(email, code).toString("hex"),
        attempts: 0,
        expiresAt: Timestamp.fromMillis(now + OTP_TTL_MS),
        resendAfter: Timestamp.fromMillis(now + OTP_RESEND_COOLDOWN_MS),
      });
      return "reserved";
    });
    if (reserveResult === "cooldown") {
      throw apiError(429, "Please wait before requesting another code.");
    }

    const smtpUser = process.env.GMAIL_SMTP_USER.trim();
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: smtpUser,
        pass: process.env.GMAIL_SMTP_APP_PASSWORD.replace(/\s/g, ""),
      },
    });

    try {
      await transporter.sendMail({
        from: { name: "99 Jagir", address: smtpUser },
        to: email,
        subject: "Your 99 Jagir verification code",
        text: `Your 99 Jagir verification code is ${code}. It expires in 10 minutes.`,
        html: `<p>Your 99 Jagir verification code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. If you did not request this code, you can ignore this email.</p>`,
      });
    } catch {
      await removeChallengeIfCurrent(challengeRef, challengeId);
      throw apiError(
        502,
        "The verification email could not be sent. Check the SMTP setup and try again.",
      );
    } finally {
      transporter.close();
    }

    response.json({ sent: true });
  }),
);

app.post(
  "/api/otp/verify",
  asyncRoute(async (request, response) => {
    const email = normalizeEmail(request.body?.email);
    const code = typeof request.body?.code === "string" ? request.body.code.trim() : "";
    const intent = request.body?.intent ?? "signup";
    if (!email || !/^\d{6}$/.test(code)) {
      throw apiError(400, "Enter the six-digit code sent to your email.");
    }
    const suggestion = emailDomainSuggestion(email);
    if (suggestion) {
      throw apiError(400, `Did you mean ${suggestion}? Please correct the email address.`);
    }
    if (!["signup", "signin", "checkout"].includes(intent)) {
      throw apiError(400, "The account verification request is invalid.");
    }

    const challengeRef = db.collection("emailOtpChallenges").doc(documentId(email));
    const now = Date.now();
    const result = await db.runTransaction(async (transaction) => {
      const current = await transaction.get(challengeRef);
      if (!current.exists) return "missing";
      const data = current.data();
      if (!data.expiresAt) return "missing";
      if (data.expiresAt.toMillis() <= now) {
        transaction.delete(challengeRef);
        return "expired";
      }
      if (data.usedAt) return "used";
      if ((data.attempts ?? 0) >= MAX_OTP_ATTEMPTS || !data.codeHash) return "locked";
      if (!matchesOtp(email, code, data.codeHash)) {
        const attempts = (data.attempts ?? 0) + 1;
        transaction.update(challengeRef, {
          attempts,
          ...(attempts >= MAX_OTP_ATTEMPTS ? { codeHash: null } : {}),
        });
        return attempts >= MAX_OTP_ATTEMPTS ? "locked" : "incorrect";
      }
      transaction.update(challengeRef, {
        codeHash: null,
        usedAt: Timestamp.fromMillis(now),
      });
      return "verified";
    });

    if (result !== "verified") {
      throw apiError(
        result === "locked" ? 429 : 400,
        result === "locked"
          ? "Too many incorrect attempts. Request a new code."
          : "The code is incorrect or expired. Request a new code if needed.",
      );
    }

    let user;
    let userAlreadyExisted = true;
    try {
      user = await auth.getUserByEmail(email);
    } catch (error) {
      if (error.code !== "auth/user-not-found") throw error;
      if (intent === "signin") {
        throw apiError(
          404,
          "No existing customer account was found for this email. Create an account first.",
        );
      }
      user = await auth.createUser({ email, emailVerified: true });
      userAlreadyExisted = false;
    }
    if (intent === "signup" && userAlreadyExisted) {
      const profile = await db.collection("users").doc(user.uid).get();
      if (profile.exists) {
        throw apiError(409, "An account with this email already exists. Please sign in.");
      }
    }
    if (intent === "signin") {
      const profile = await db.collection("users").doc(user.uid).get();
      if (!profile.exists) {
        throw apiError(
          404,
          "No existing customer account was found for this email. Create an account first.",
        );
      }
    }
    if (!user.emailVerified) {
      user = await auth.updateUser(user.uid, { emailVerified: true });
    }

    response.json({ customToken: await auth.createCustomToken(user.uid) });
  }),
);

app.post(
  "/api/admin/customers/delete",
  asyncRoute(async (request, response) => {
    await verifyEnabledAdmin(request);
    const uid = request.body?.uid;
    if (
      typeof uid !== "string" ||
      uid.length < 1 ||
      uid.length > 128 ||
      uid.trim() !== uid ||
      uid.includes("/")
    ) {
      throw apiError(400, "A valid customer ID is required.");
    }

    const profileRef = db.collection("users").doc(uid);
    const [profileSnapshot, targetAdminSnapshot] = await Promise.all([
      profileRef.get(),
      db.collection("admins").doc(uid).get(),
    ]);
    if (targetAdminSnapshot.exists) {
      throw apiError(403, "Admin accounts cannot be deleted from Customer accounts.");
    }
    if (!profileSnapshot.exists) {
      throw apiError(404, "The customer profile was not found.");
    }

    await db.collection("deletedCustomerUids").doc(uid).set({});

    try {
      await auth.deleteUser(uid);
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
      if (code !== "auth/user-not-found") throw error;
    }

    const [deletedOrders, deletedNotifications, deletedAddresses] = await Promise.all([
      deleteCustomerDocuments("orders", uid),
      deleteCustomerDocuments("adminNotifications", uid),
      deleteCustomerDocuments("customerAddresses", uid),
    ]);
    await profileRef.delete();
    response.json({ deleted: true, deletedOrders, deletedNotifications, deletedAddresses });
  }),
);

app.use((error, _request, response, _next) => {
  const status = error.status === 413 ? 413 : Number.isInteger(error.status) ? error.status : 500;
  if (status === 500) {
    console.error("OTP API request failed.", error.code ?? error.name ?? "unknown error");
  }
  response.status(status).json({
    error:
      status === 500
        ? "The verification service encountered an error. Please try again."
        : error.status === 413
          ? "The request was too large."
          : error.message,
  });
});

const port = Number(process.env.PORT ?? "8787");
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}
app.listen(port, () => {
  console.log(`OTP API listening on port ${port}.`);
});
