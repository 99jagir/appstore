# Firebase setup

The storefront and the standalone admin app share one Firebase project. The storefront keeps its
demo catalog when Firebase is not configured; once configured, catalog and storefront edits sync
through Firestore in real time.

## 1. Create Firebase services

1. Create a Firebase project and register a Web app in Project settings.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. Create a **Cloud Firestore** database.
4. Copy the six web app configuration values into both `.env` files using the corresponding
   `VITE_FIREBASE_*` names from `.env.example` and `admin/.env.example`. These are public client
   configuration values, not server credentials. Do not put service-account keys in either app.

Firebase Storage is optional. It can require a billing account to create a bucket. Leave
`VITE_FIREBASE_STORAGE_ENABLED=false` (the default) to avoid using Storage; product and banner
images can be supplied as hosted image URLs in the admin. You do not need to create a Storage
bucket or publish `storage.rules` for this setup.

If you later choose to enable Firebase Storage, create a bucket, set
`VITE_FIREBASE_STORAGE_ENABLED=true` and `VITE_FIREBASE_STORAGE_BUCKET` in both env files, then
publish `storage.rules`. Review Google Cloud billing and potential charges before enabling it.

Restart each Vite dev server after changing its environment file.

## 2. Configure the standalone email OTP API

The six-digit OTP sender is a separate Node.js API in `otp-api/`; Gmail SMTP credentials stay on
that server, not in the storefront or Firebase. The API uses the Firebase Admin SDK to store hashed
OTP challenges in Firestore and create a Firebase Auth custom token after successful verification.
Customer profiles and orders remain in Firebase. Codes expire after 10 minutes, can be resent once
per minute, and have a five-attempt limit plus an IP sending limit. Before sending, the API also
checks that the email domain has a mail server (MX) record, which rejects mistyped or
non-mail-capable domains without contacting them. This cannot confirm that a particular mailbox
exists on a valid domain, so delivery failures can still occur for nonexistent recipient accounts.
Phone numbers are saved for delivery but are not SMS-verified.

This design does **not** use Firebase Cloud Functions and does not require Blaze just to deploy the
OTP API. Firestore/Auth usage and the API host still have their own quotas and pricing.

   1. Enable 2-Step Verification on the Gmail sender account and create a Google App Password. Use
      the App Password, not your normal Gmail password. Gmail sending limits apply, and some
      Workspace accounts do not allow App Passwords.
   2. Create a dedicated Google Cloud service account for the API, grant only the permissions needed
      to administer Firebase Authentication and read/write Firestore (for example, Firebase
      Authentication Admin and Cloud Datastore User), then create a JSON key. Keep the key private:
      do not commit it, put it in a frontend `.env`, or share it in chat. Prefer workload identity
      over a downloaded key when the API host supports it.
   3. Copy `otp-api/.env.example` to `otp-api/.env` for local development. Set:
      - `FIREBASE_PROJECT_ID` to the same project ID used by `admin/.env`.
      - `FIREBASE_SERVICE_ACCOUNT_JSON` to the service-account JSON as a single-line JSON value.
      - `GMAIL_SMTP_USER` and `GMAIL_SMTP_APP_PASSWORD` to the Gmail sender and App Password.
      - `EMAIL_OTP_PEPPER` to a separate, high-entropy random value generated with a password
      manager.
      - `ALLOWED_ORIGINS` to the exact storefront and admin app origins, comma-separated. Include
      `http://localhost:4174` for the local admin app and add both production app origins before
      launch.
   4. Install and start the API:

      ```sh
      npm --prefix otp-api install
      npm --prefix otp-api start
      ```

   5. In the storefront root `.env`, set `VITE_OTP_API_URL=http://localhost:8787` for local
      development. For production, use the HTTPS URL of the separately deployed API. Restart the
      storefront after changing `.env`. Set the same `VITE_OTP_API_URL` in `admin/.env` and restart
      the admin app.
   6. Deploy `otp-api/` to a Node.js 20+ host that supports outbound HTTPS/SMTP and configure the same
      environment variables in that host's secret/environment settings. Set `TRUST_PROXY_HOPS` to
      the number of trusted reverse proxies in front of the API (use `0` for local development).

   The admin app continues to use Email/Password sign-in; customer accounts use email OTP and do not
   need a password.

   The API's `POST /api/admin/customers/delete` endpoint verifies the caller's Firebase ID token
   and enabled `admins/{uid}` record before deleting the customer's Firebase Auth account, profile,
   linked orders, saved customer addresses, and related customer notifications. It retains an empty
   `deletedCustomerUids/{uid}` marker (the UID is only the document key) so a still-valid customer
   token cannot recreate the profile or place new orders. The admin app never receives Firebase
   Admin credentials.

## 3. Publish security rules and authorize an admin

Publish the repository's `firestore.rules` to the same Firebase project using the Firebase Console
or Firebase CLI, for example:

```sh
firebase deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
```

Do this before using either app. The storefront stores additional customer addresses in the
`customerAddresses` collection, and the admin customer screen reads those addresses under these
rules. Customers can save up to three distinct delivery addresses, including their profile address;
new records use the `${uid}_primary`, `${uid}_2`, and `${uid}_3` document IDs. Checkout lets the
customer select one saved address for each order. Admin order cancellations create customer-owned
records in `customerNotifications`; customers can read these and mark them as read. Republish
`firestore.rules` after rule changes.
Publish `storage.rules` only if you enabled Firebase Storage.

To receive cart order requests on WhatsApp, open **Admin → Content management** and set the
**Cart order-request WhatsApp number** with its country code. The cart shows only the WhatsApp icon;
the number is used as the WhatsApp destination.

Create the administrator account under **Authentication → Users**. Then, in Firestore, create a
document in the `admins` collection whose document ID is the new user's Firebase UID, with this
field:

```json
{
  "enabled": true
}
```

The apps intentionally do not let clients create or edit admin records. Only accounts with this
document can access admin data. Product image uploads are available only when Firebase Storage is
enabled; otherwise use hosted image URLs.

The admin header's notification center keeps new customer signups and new orders in Firestore. The
storefront writes each notification atomically with its profile or order, and read status is tracked
per admin account. Publish the latest `firestore.rules` before using this feature.

## 4. Run the apps

From the project root, run `npm run dev` for the storefront. In a separate terminal, run
`npm --prefix admin run dev` for the admin app (port 4174). Sign in with the authorized email/password
account. In **Overview**, select **Publish sample catalog** to add the starter products and
storefront content; the operation writes to the configured Firebase project.

Build independently with `npm run build` from the root and `npm --prefix admin run build` for the
admin app.

## Checkout limitation

Checkout now requires a verified customer account and associates the order with its Firebase Auth
UID. Admins can view customers and their linked orders in **Customers**. Firestore rules restrict
profile access and order creation, but checkout is still a client-side demo: the browser supplies
item prices and totals. Do not accept real payments or rely on these totals for fulfillment until a
trusted backend recomputes prices and stock, validates the order, and confirms payment server-side.
