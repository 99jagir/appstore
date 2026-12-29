import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { FirebaseError } from "firebase/app";
import {
  deleteUser,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithPopup,
  signOut,
  type OAuthCredential,
} from "firebase/auth";
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import {
  bannerImages as demoBannerImages,
  bundleOffers as demoBundleOffers,
  categories as demoCategories,
  defaultStorefrontContent,
  homeMixedIds,
  products as demoProducts,
  serviceAreas as demoServiceAreas,
} from "../../../data/store";
import { isFirebaseConfigured, firebaseAuth, firebaseDb } from "../../../lib/firebase";
import { capitalizeWords } from "../../../lib/textFormatting";
import { getEmailDomainSuggestion, isValidEmailAddress } from "../../../lib/emailValidation";
import {
  MAX_SAVED_CUSTOMER_ADDRESSES,
  mergeCustomerAddressOptions,
} from "../lib/customerAddresses";
import {
  saveStoreOrder,
  subscribeToCustomerAddresses,
  subscribeToCustomerNotifications,
  subscribeToCustomerOrders,
  subscribeToCollection,
  subscribeToStorefrontContent,
  type StoreDocument,
} from "../../../lib/storefrontRepository";
import type {
  ActivePage,
  BundleOffer,
  BrowsePage,
  CustomerNotification,
  CustomerSavedAddress,
  IconName,
  PlacedOrderSummary,
  Product,
  ServiceArea,
  StoreBanner,
  StoreCategory,
  StoreOrder,
  StorefrontContent,
} from "../../../types/store";

const availableIcons = new Set<string>([
  "home",
  "grid",
  "cart",
  "user",
  "search",
  "pin",
  "chevron",
  "arrow",
  "plus",
  "minus",
  "close",
  "bag",
  "sparkle",
  "leaf",
  "utensils",
  "gift",
  "flame",
  "book",
  "heart",
  "party",
  "electronics",
  "whatsapp",
  "sprout",
  "back",
  "check",
  "shield",
  "edit",
]);

function parseProductDocument(document: StoreDocument): Product {
  const { data } = document;
  const id = Number(data.id ?? document.id);
  const price = Number(data.price);
  if (
    !Number.isSafeInteger(id) ||
    typeof data.name !== "string" ||
    typeof data.category !== "string" ||
    typeof data.detail !== "string" ||
    typeof data.description !== "string" ||
    ![199, 99, 79, 49].includes(price) ||
    typeof data.icon !== "string" ||
    !availableIcons.has(data.icon)
  ) {
    throw new Error(`Product "${document.id}" has invalid catalog data.`);
  }
  return {
    id,
    name: data.name,
    detail: data.detail,
    description: data.description,
    price: price as Product["price"],
    oldPrice: Number(data.oldPrice) || price,
    category: data.category,
    icon: data.icon as IconName,
    tone: typeof data.tone === "string" ? data.tone : "sage",
    badge: typeof data.badge === "string" ? data.badge : "",
    stock: Number(data.stock) || 0,
    isActive: data.isActive !== false,
    imageUrl: typeof data.imageUrl === "string" ? data.imageUrl : "",
    sku: typeof data.sku === "string" ? data.sku : "",
    featured: data.featured === true,
  };
}

function parseCategoryDocument(document: StoreDocument): StoreCategory {
  const { data } = document;
  if (
    typeof data.name !== "string" ||
    typeof data.icon !== "string" ||
    !availableIcons.has(data.icon)
  ) {
    throw new Error(`Category "${document.id}" has invalid catalog data.`);
  }
  return {
    id: document.id,
    name: data.name,
    icon: data.icon as IconName,
    tone: typeof data.tone === "string" ? data.tone : "sage",
    sortOrder: Number(data.sortOrder) || 0,
    isActive: data.isActive !== false,
  };
}

function parseBundleDocument(document: StoreDocument): BundleOffer {
  const { data } = document;
  if (typeof data.title !== "string" || !Array.isArray(data.productIds)) {
    throw new Error(`Bundle "${document.id}" has invalid catalog data.`);
  }
  return {
    id: document.id,
    title: data.title,
    description: typeof data.description === "string" ? data.description : "",
    productIds: data.productIds.map(Number).filter(Number.isSafeInteger),
    ...(Number.isFinite(Number(data.price)) ? { price: Number(data.price) } : {}),
    ...(Number.isFinite(Number(data.originalPrice))
      ? { originalPrice: Number(data.originalPrice) }
      : {}),
    isActive: data.isActive !== false,
  };
}

function getBundleKey(bundle: BundleOffer, index: number) {
  return bundle.id ?? `bundle-${index}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

type CustomerOrderHistoryItem = {
  id: string;
  orderId: string;
  createdAt: unknown;
  name: string;
  email: string;
  phone: string;
  address: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  savings: number;
  status: string;
  deliveryStatus: string;
  items: Array<{ name: string; quantity: number; unitPrice?: number }>;
};

function parseCustomerOrder(document: StoreDocument): CustomerOrderHistoryItem {
  const { data } = document;
  if (
    typeof data.orderId !== "string" ||
    typeof data.total !== "number" ||
    !Number.isFinite(data.total) ||
    !Array.isArray(data.items)
  ) {
    throw new Error(`Order "${document.id}" has invalid history data.`);
  }

  const items = data.items.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      typeof item.quantity !== "number" ||
      !Number.isFinite(item.quantity)
    ) {
      throw new Error(`Order "${document.id}" has invalid item data.`);
    }
    return {
      name: item.name,
      quantity: item.quantity,
      ...(typeof item.unitPrice === "number" &&
      Number.isFinite(item.unitPrice) &&
      item.unitPrice >= 0
        ? { unitPrice: item.unitPrice }
        : {}),
    };
  });

  return {
    id: document.id,
    orderId: data.orderId,
    createdAt: data.createdAt,
    name: typeof data.name === "string" ? data.name : "",
    email: typeof data.email === "string" ? data.email : "",
    phone: typeof data.phone === "string" ? data.phone : "",
    address:
      typeof data.addressLine === "string" && data.addressLine.trim()
        ? data.addressLine
        : [data.locality, data.pin].filter((part) => typeof part === "string").join(", "),
    paymentMethod: typeof data.paymentMethod === "string" ? data.paymentMethod : "unknown",
    paymentStatus: typeof data.paymentStatus === "string" ? data.paymentStatus : "unknown",
    total: data.total,
    savings: typeof data.savings === "number" && Number.isFinite(data.savings) ? data.savings : 0,
    status: typeof data.status === "string" ? data.status : "unknown",
    deliveryStatus: typeof data.deliveryStatus === "string" ? data.deliveryStatus : "unknown",
    items,
  };
}

function parseCustomerSavedAddress(document: StoreDocument): CustomerSavedAddress {
  const { data } = document;
  const requiredFields = [
    "customerId",
    "locality",
    "pin",
    "houseNo",
    "street",
    "landmark",
    "addressLine",
  ];
  if (
    requiredFields.some((field) => typeof data[field] !== "string") ||
    typeof data.pin !== "string" ||
    !/^\d{6}$/.test(data.pin)
  ) {
    throw new Error(`Saved address "${document.id}" has invalid data.`);
  }
  return {
    id: document.id,
    customerId: data.customerId,
    locality: data.locality,
    pin: data.pin,
    houseNo: data.houseNo,
    street: data.street,
    landmark: data.landmark,
    addressLine: data.addressLine,
    createdAt: data.createdAt,
  };
}

function getOrderTimestamp(value: unknown): number {
  return value instanceof Timestamp ? value.toMillis() : 0;
}

async function postOtpApi(path: "send" | "verify", payload: Record<string, string>) {
  const apiUrl = import.meta.env.VITE_OTP_API_URL?.trim().replace(/\/+$/, "");
  if (!apiUrl) {
    throw new Error(
      "Email verification API is not configured. Set VITE_OTP_API_URL and restart the storefront.",
    );
  }

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/otp/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "The email verification service is unavailable. Check that the OTP API is running and VITE_OTP_API_URL is reachable from this browser.",
    );
  }
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The email verification API returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(
      isRecord(result) && typeof result.error === "string"
        ? result.error
        : "The email verification request failed.",
    );
  }
  if (!isRecord(result)) {
    throw new Error("The email verification API returned an invalid response.");
  }
  return result;
}

function parseBannerDocument(document: StoreDocument): StoreBanner {
  const { data } = document;
  if (typeof data.src !== "string" || typeof data.alt !== "string") {
    throw new Error(`Banner "${document.id}" has invalid catalog data.`);
  }
  return {
    id: document.id,
    src: data.src,
    alt: data.alt,
    overlay: typeof data.overlay === "string" ? data.overlay : "from-[#03444a]/95 via-[#006f73]/76",
    sortOrder: Number(data.sortOrder) || 0,
    isActive: data.isActive !== false,
  };
}

function parseServiceAreaDocument(document: StoreDocument): ServiceArea {
  const { data } = document;
  if (typeof data.name !== "string" || typeof data.pin !== "string") {
    throw new Error(`Service area "${document.id}" has invalid catalog data.`);
  }
  return { id: document.id, name: data.name, pin: data.pin, isActive: data.isActive !== false };
}

export function useStorefront() {
  const [products, setProducts] = useState<Product[]>(isFirebaseConfigured ? [] : demoProducts);
  const [categories, setCategories] = useState<StoreCategory[]>(
    isFirebaseConfigured ? [] : demoCategories,
  );
  const [bundleOffers, setBundleOffers] = useState<BundleOffer[]>(
    isFirebaseConfigured ? [] : demoBundleOffers,
  );
  const [bannerImages, setBannerImages] = useState<StoreBanner[]>(demoBannerImages);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>(demoServiceAreas);
  const [storefrontContent, setStorefrontContent] =
    useState<StorefrontContent>(defaultStorefrontContent);
  const [catalogError, setCatalogError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [query, setQuery] = useState("");
  const [activePage, setActivePage] = useState<ActivePage>({ type: "home" });
  const [activePanel, setActivePanel] = useState<"menu" | "cart" | "account" | null>(null);
  const [activeBanner, setActiveBanner] = useState(0);
  const [activeProductSlide, setActiveProductSlide] = useState(0);
  const [bundleQuantities, setBundleQuantities] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<Record<number, number>>({});
  const [accountCreated, setAccountCreated] = useState(false);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [customerError, setCustomerError] = useState("");
  const [customerOrders, setCustomerOrders] = useState<CustomerOrderHistoryItem[]>([]);
  const [isLoadingCustomerOrders, setIsLoadingCustomerOrders] = useState(false);
  const [customerOrdersError, setCustomerOrdersError] = useState("");
  const [customerNotifications, setCustomerNotifications] = useState<CustomerNotification[]>([]);
  const [customerNotificationsError, setCustomerNotificationsError] = useState("");
  const [savedCustomerAddresses, setSavedCustomerAddresses] = useState<CustomerSavedAddress[]>([]);
  const [isLoadingCustomerAddresses, setIsLoadingCustomerAddresses] = useState(false);
  const [customerAddressError, setCustomerAddressError] = useState("");
  const [accountForm, setAccountForm] = useState({
    name: "",
    email: "",
    phone: "",
    locality: "",
    houseNo: "",
    street: "",
    landmark: "",
  });
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappJoined, setWhatsappJoined] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(serviceAreas[0]);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locationQuery, setLocationQuery] = useState(
    `${serviceAreas[0].pin}, ${serviceAreas[0].name}, Hyderabad`,
  );
  const [pendingLocation, setPendingLocation] = useState<(typeof serviceAreas)[number] | null>(
    serviceAreas[0],
  );
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [customerAddressMode, setCustomerAddressMode] = useState<"saved" | "search" | "address">(
    "saved",
  );
  const [newCustomerAddress, setNewCustomerAddress] = useState({
    houseNo: "",
    street: "",
    landmark: "",
  });
  const [isSavingCustomerAddress, setIsSavingCustomerAddress] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"address" | "payment">("address");
  const [isEditingCheckoutAddress, setIsEditingCheckoutAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"upi_now" | "upi_qr" | "cod">("upi_now");
  const [selectedUpiApp, setSelectedUpiApp] = useState<"GPay" | "PhonePe" | "Paytm">("GPay");
  const [upiId, setUpiId] = useState("");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderSummary | null>(null);
  const [otpFlow, setOtpFlow] = useState<"account" | "signin" | "address" | null>(null);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const [isSigningInWithGoogle, setIsSigningInWithGoogle] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState<OAuthCredential | null>(
    null,
  );
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const currentProfileAddress: CustomerSavedAddress | null =
    customerId && accountCreated && accountForm.locality
      ? {
          id: "current-profile",
          customerId,
          locality: accountForm.locality,
          pin:
            serviceAreas.find((area) => area.name === accountForm.locality)?.pin ||
            selectedLocation.pin,
          houseNo: accountForm.houseNo,
          street: accountForm.street,
          landmark: accountForm.landmark,
          addressLine: `${accountForm.houseNo}, ${accountForm.street}, Landmark: ${accountForm.landmark}`,
          createdAt: null,
        }
      : null;
  const savedCustomerAddressOptions = mergeCustomerAddressOptions(
    currentProfileAddress,
    savedCustomerAddresses,
  );

  const syncCustomerLocation = (locality: string, pin: string) => {
    const location = { name: locality, pin };
    setSelectedLocation(location);
    setPendingLocation(location);
    setLocationQuery(`${pin}, ${capitalizeWords(locality)}, Hyderabad`);
  };

  const beginAddingCustomerAddress = () => {
    setCustomerAddressError("");
    if (isLoadingCustomerAddresses) {
      setCustomerAddressError("Please wait while your saved addresses finish loading.");
      return;
    }
    if (savedCustomerAddressOptions.length >= MAX_SAVED_CUSTOMER_ADDRESSES) {
      setCustomerAddressError(
        `You can save up to ${MAX_SAVED_CUSTOMER_ADDRESSES} delivery addresses.`,
      );
      return;
    }
    setNewCustomerAddress({ houseNo: "", street: "", landmark: "" });
    setPendingLocation(null);
    setLocationQuery("");
    setShowLocationDropdown(true);
    setCustomerAddressMode("search");
  };

  const chooseNewCustomerLocation = (area: ServiceArea) => {
    setCustomerAddressError("");
    setPendingLocation(area);
    setLocationQuery(`${area.pin}, ${capitalizeWords(area.name)}, Hyderabad`);
    setShowLocationDropdown(false);
    setCustomerAddressMode("address");
  };

  const selectSavedCustomerAddress = async (address: CustomerSavedAddress): Promise<boolean> => {
    const user = firebaseAuth?.currentUser;
    if (!user || !firebaseDb || address.customerId !== user.uid) {
      setCustomerAddressError("Sign in to select one of your saved addresses.");
      return false;
    }

    setIsSavingCustomerAddress(true);
    setCustomerAddressError("");
    try {
      const houseNo = capitalizeWords(address.houseNo);
      const street = capitalizeWords(address.street);
      const landmark = capitalizeWords(address.landmark);
      const addressLine = capitalizeWords(address.addressLine);
      await updateDoc(doc(firebaseDb, "users", user.uid), {
        locality: address.locality,
        pin: address.pin,
        houseNo,
        street,
        landmark,
        addressLine,
        updatedAt: serverTimestamp(),
      });
      setAccountForm((current) => ({
        ...current,
        locality: address.locality,
        houseNo,
        street,
        landmark,
      }));
      syncCustomerLocation(address.locality, address.pin);
      setShowLocationModal(false);
      return true;
    } catch (error) {
      setCustomerAddressError(
        error instanceof Error ? error.message : "The saved address could not be selected.",
      );
      return false;
    } finally {
      setIsSavingCustomerAddress(false);
    }
  };

  const chooseCheckoutAddress = (address: CustomerSavedAddress) => {
    if (!customerId || address.customerId !== customerId) {
      setOrderError("Please sign in to choose one of your saved delivery addresses.");
      return;
    }
    setAccountForm((current) => ({
      ...current,
      locality: address.locality,
      houseNo: address.houseNo,
      street: address.street,
      landmark: address.landmark,
    }));
    syncCustomerLocation(address.locality, address.pin);
    setIsEditingCheckoutAddress(false);
  };

  useEffect(() => {
    const auth = firebaseAuth;
    const db = firebaseDb;
    if (!auth || !db) return;
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        setCustomerId(null);
        setAccountCreated(false);
        setVerifiedEmail("");
        return;
      }
      setCustomerId(user.uid);
      setVerifiedEmail(user.email ?? "");
      void getDoc(doc(db, "users", user.uid))
        .then((profile) => {
          if (!profile.exists()) return;
          const data = profile.data();
          if (typeof data.locality === "string" && typeof data.pin === "string") {
            syncCustomerLocation(data.locality, data.pin);
          }
          setAccountForm((current) => ({
            ...current,
            name: typeof data.name === "string" ? data.name : current.name,
            email: typeof data.email === "string" ? data.email : (user.email ?? current.email),
            phone: typeof data.phone === "string" ? data.phone : current.phone,
            locality: typeof data.locality === "string" ? data.locality : current.locality,
            houseNo: typeof data.houseNo === "string" ? data.houseNo : current.houseNo,
            street: typeof data.street === "string" ? data.street : current.street,
            landmark: typeof data.landmark === "string" ? data.landmark : current.landmark,
          }));
          setAccountCreated(true);
          setCustomerError("");
        })
        .catch((error: unknown) => {
          setCustomerError(
            error instanceof Error ? error.message : "Customer profile could not be loaded.",
          );
        });
    });
  }, []);

  useEffect(() => {
    if (!firebaseDb || !customerId) {
      setCustomerOrders([]);
      setIsLoadingCustomerOrders(false);
      setCustomerOrdersError("");
      return;
    }

    setCustomerOrders([]);
    setIsLoadingCustomerOrders(true);
    setCustomerOrdersError("");
    return subscribeToCustomerOrders(
      firebaseDb,
      customerId,
      (documents) => {
        try {
          setCustomerOrders(
            documents
              .map(parseCustomerOrder)
              .sort(
                (left, right) =>
                  getOrderTimestamp(right.createdAt) - getOrderTimestamp(left.createdAt),
              ),
          );
          setCustomerOrdersError("");
        } catch (error) {
          setCustomerOrdersError(
            error instanceof Error ? error.message : "Customer order history could not be loaded.",
          );
        } finally {
          setIsLoadingCustomerOrders(false);
        }
      },
      (error) => {
        setCustomerOrdersError(error.message);
        setIsLoadingCustomerOrders(false);
      },
    );
  }, [customerId]);

  useEffect(() => {
    if (!firebaseDb || !customerId) {
      setCustomerNotifications([]);
      setCustomerNotificationsError("");
      return;
    }
    return subscribeToCustomerNotifications(
      firebaseDb,
      customerId,
      (documents) => {
        try {
          const parsed = documents.map(({ id, data }): CustomerNotification => {
            if (
              data.customerId !== customerId ||
              data.type !== "order_cancelled" ||
              typeof data.orderId !== "string" ||
              typeof data.message !== "string" ||
              typeof data.read !== "boolean"
            ) {
              throw new Error(`Customer notification "${id}" has invalid data.`);
            }
            return {
              id,
              customerId,
              type: "order_cancelled",
              orderId: data.orderId,
              message: data.message,
              createdAt: data.createdAt,
              read: data.read,
            };
          });
          parsed.sort(
            (left, right) => getOrderTimestamp(right.createdAt) - getOrderTimestamp(left.createdAt),
          );
          setCustomerNotifications(parsed);
          setCustomerNotificationsError("");
        } catch (error) {
          setCustomerNotificationsError(
            error instanceof Error ? error.message : "Customer notifications could not be loaded.",
          );
        }
      },
      (error) => setCustomerNotificationsError(error.message),
    );
  }, [customerId]);

  const markCustomerNotificationRead = async (notificationId: string) => {
    if (!firebaseDb || !customerId) {
      setCustomerNotificationsError("Sign in to manage your notifications.");
      return false;
    }
    try {
      await updateDoc(doc(firebaseDb, "customerNotifications", notificationId), { read: true });
      setCustomerNotificationsError("");
      return true;
    } catch (error) {
      setCustomerNotificationsError(
        error instanceof Error ? error.message : "Notification could not be marked as read.",
      );
      return false;
    }
  };

  useEffect(() => {
    if (!firebaseDb || !customerId) {
      setSavedCustomerAddresses([]);
      setIsLoadingCustomerAddresses(false);
      setCustomerAddressError("");
      return;
    }

    setSavedCustomerAddresses([]);
    setIsLoadingCustomerAddresses(true);
    setCustomerAddressError("");
    return subscribeToCustomerAddresses(
      firebaseDb,
      customerId,
      (documents) => {
        try {
          setSavedCustomerAddresses(documents.map(parseCustomerSavedAddress));
          setCustomerAddressError("");
        } catch (error) {
          setCustomerAddressError(
            error instanceof Error ? error.message : "Saved addresses could not be loaded.",
          );
        } finally {
          setIsLoadingCustomerAddresses(false);
        }
      },
      (error) => {
        setCustomerAddressError(error.message);
        setIsLoadingCustomerAddresses(false);
      },
    );
  }, [customerId]);

  useEffect(() => {
    if (!firebaseDb) return;
    const handleError = (error: Error) => setCatalogError(error.message);
    const subscriptions = [
      subscribeToCollection(
        firebaseDb,
        "products",
        (documents) => {
          try {
            setProducts(
              documents
                .map(parseProductDocument)
                .filter((product) => product.isActive !== false)
                .sort((left, right) => left.name.localeCompare(right.name)),
            );
            setCatalogError("");
          } catch (error) {
            handleError(error instanceof Error ? error : new Error("Unable to load products."));
          }
        },
        handleError,
      ),
      subscribeToCollection(
        firebaseDb,
        "categories",
        (documents) => {
          try {
            setCategories(
              documents
                .map(parseCategoryDocument)
                .filter((category) => category.isActive !== false)
                .sort(
                  (left, right) =>
                    (left.sortOrder ?? 0) - (right.sortOrder ?? 0) ||
                    left.name.localeCompare(right.name),
                ),
            );
            setCatalogError("");
          } catch (error) {
            handleError(error instanceof Error ? error : new Error("Unable to load categories."));
          }
        },
        handleError,
      ),
      subscribeToCollection(
        firebaseDb,
        "bundles",
        (documents) => {
          try {
            setBundleOffers(
              documents.map(parseBundleDocument).filter((bundle) => bundle.isActive !== false),
            );
            setCatalogError("");
          } catch (error) {
            handleError(error instanceof Error ? error : new Error("Unable to load bundles."));
          }
        },
        handleError,
      ),
      subscribeToCollection(
        firebaseDb,
        "banners",
        (documents) => {
          try {
            const banners = documents
              .map(parseBannerDocument)
              .filter((banner) => banner.isActive !== false)
              .sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0));
            setBannerImages(banners.length ? banners : demoBannerImages);
            setActiveBanner(0);
            setCatalogError("");
          } catch (error) {
            handleError(error instanceof Error ? error : new Error("Unable to load banners."));
          }
        },
        handleError,
      ),
      subscribeToCollection(
        firebaseDb,
        "serviceAreas",
        (documents) => {
          try {
            const areas = documents
              .map(parseServiceAreaDocument)
              .filter((area) => area.isActive !== false);
            const nextAreas = areas.length ? areas : demoServiceAreas;
            setServiceAreas(nextAreas);
            setSelectedLocation(
              (current) => nextAreas.find((area) => area.name === current.name) ?? nextAreas[0],
            );
            setCatalogError("");
          } catch (error) {
            handleError(
              error instanceof Error ? error : new Error("Unable to load delivery areas."),
            );
          }
        },
        handleError,
      ),
      subscribeToStorefrontContent(
        firebaseDb,
        (content) => {
          setStorefrontContent({
            ...defaultStorefrontContent,
            ...(content ?? {}),
          } as StorefrontContent);
          setCatalogError("");
        },
        handleError,
      ),
    ];
    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveBanner((current) => (current + 1) % bannerImages.length);
    }, 5500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!otpFlow || otpTimer <= 0) return;
    const timeout = window.setTimeout(() => {
      setOtpTimer((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [otpFlow, otpTimer]);

  const searchTerm = query.trim().toLowerCase();

  const homeProducts = useMemo(() => {
    if (searchTerm) {
      return products.filter((product) =>
        `${product.name} ${product.detail} ${product.category} ${product.price}`
          .toLowerCase()
          .includes(searchTerm),
      );
    }
    const featuredProducts = products.filter((product) => product.featured);
    if (featuredProducts.length) return featuredProducts.slice(0, 8);
    const demoHighlights = homeMixedIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product): product is Product => product !== undefined);
    return demoHighlights.length ? demoHighlights : products.slice(0, 8);
  }, [products, searchTerm]);

  const innerProducts = useMemo(() => {
    if (activePage.type === "price") {
      return products.filter((product) => {
        const priceMatch = product.price === activePage.price;
        const categoryMatch =
          activePage.category === "All" || product.category === activePage.category;
        const searchMatch =
          !searchTerm ||
          `${product.name} ${product.detail} ${product.category}`
            .toLowerCase()
            .includes(searchTerm);
        return priceMatch && categoryMatch && searchMatch;
      });
    }
    if (activePage.type === "category" && activePage.filter !== "Bundles") {
      return products.filter((product) => {
        const categoryMatch = product.category === activePage.category;
        const priceMatch = activePage.filter === "All" || product.price === activePage.filter;
        const searchMatch =
          !searchTerm ||
          `${product.name} ${product.detail} ${product.price}`.toLowerCase().includes(searchTerm);
        return categoryMatch && priceMatch && searchMatch;
      });
    }
    return [];
  }, [activePage, products, searchTerm]);

  const visibleBundles = useMemo(() => {
    return bundleOffers
      .map((bundle, index) => ({
        ...bundle,
        bundleKey: getBundleKey(bundle, index),
        index,
        price: bundle.price ?? storefrontContent.bundlePrice,
        originalPrice: bundle.originalPrice ?? storefrontContent.bundleOriginalPrice,
        items: bundle.productIds
          .map((id) => products.find((product) => product.id === id))
          .filter((product): product is Product => product !== undefined),
      }))
      .filter((bundle) => bundle.items.length === bundle.productIds.length)
      .filter((bundle) => {
        const filterCategory =
          activePage.type === "bundles"
            ? activePage.category
            : activePage.type === "category" && activePage.filter === "Bundles"
              ? activePage.category
              : "All";
        const categoryMatch =
          filterCategory === "All" || bundle.items.some((item) => item.category === filterCategory);
        const searchMatch =
          !searchTerm ||
          `${bundle.title} ${bundle.description ?? ""} ${bundle.items.map((item) => `${item.name} ${item.category}`).join(" ")}`
            .toLowerCase()
            .includes(searchTerm);
        return categoryMatch && searchMatch;
      });
  }, [activePage, bundleOffers, products, searchTerm, storefrontContent]);

  useEffect(() => {
    const availableKeys = new Set(
      bundleOffers
        .filter((bundle) =>
          bundle.productIds.every((id) => products.some((product) => product.id === id)),
        )
        .map(getBundleKey),
    );
    setBundleQuantities((current) => {
      const availableEntries = Object.entries(current).filter(
        ([bundleKey, quantity]) => quantity > 0 && availableKeys.has(bundleKey),
      );
      return availableEntries.length === Object.keys(current).length
        ? current
        : Object.fromEntries(availableEntries);
    });
  }, [bundleOffers, products]);

  const bundleIncludedProducts = useMemo(() => {
    const seen = new Set<number>();
    const list: Product[] = [];
    visibleBundles.forEach((bundle) => {
      bundle.items.forEach((item) => {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
        }
      });
    });
    return list;
  }, [visibleBundles]);

  const selectedProduct = useMemo(() => {
    if (activePage.type !== "product") return null;
    return products.find((product) => product.id === activePage.productId) ?? null;
  }, [activePage]);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const sameCategory = products.filter(
      (item) => item.category === selectedProduct.category && item.id !== selectedProduct.id,
    );
    if (sameCategory.length >= 4) return sameCategory.slice(0, 4);
    const samePriceFill = products.filter(
      (item) =>
        item.id !== selectedProduct.id &&
        item.category !== selectedProduct.category &&
        item.price === selectedProduct.price,
    );
    return [...sameCategory, ...samePriceFill].slice(0, 4);
  }, [products, selectedProduct]);

  const youMayAlsoLikeProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const excludedIds = new Set([selectedProduct.id, ...relatedProducts.map((item) => item.id)]);
    const otherPicks = products.filter((item) => !excludedIds.has(item.id));
    const sameTier = otherPicks.filter((item) => item.price === selectedProduct.price);
    const differentTier = otherPicks.filter((item) => item.price !== selectedProduct.price);
    return [...sameTier.slice(0, 2), ...differentTier].slice(0, 4);
  }, [products, selectedProduct, relatedProducts]);

  const filteredLocations = useMemo(() => {
    const raw = locationQuery.trim().toLowerCase();
    if (!raw) return serviceAreas;
    const exactFormatted = pendingLocation
      ? `${pendingLocation.pin}, ${pendingLocation.name}, hyderabad`.toLowerCase()
      : "";
    if (raw === exactFormatted) return serviceAreas;
    return serviceAreas.filter((area) =>
      `${area.pin} ${area.name} hyderabad telangana`.toLowerCase().includes(raw),
    );
  }, [locationQuery, pendingLocation]);

  const openLocationPopup = () => {
    setCustomerAddressError("");
    if (customerId) {
      setCustomerAddressMode("saved");
      setShowLocationDropdown(false);
      setShowLocationModal(true);
      return;
    }
    setPendingLocation(selectedLocation);
    setLocationQuery(
      `${selectedLocation.pin}, ${capitalizeWords(selectedLocation.name)}, Hyderabad`,
    );
    setShowLocationDropdown(false);
    setShowLocationModal(true);
  };

  const confirmLocationSelection = () => {
    const match = pendingLocation || (filteredLocations.length === 1 ? filteredLocations[0] : null);
    if (!match) return;
    setSelectedLocation(match);
    setAccountForm((current) => ({
      ...current,
      locality: current.locality || match.name,
    }));
    setShowLocationModal(false);
  };

  const selectedBundleCount = Object.values(bundleQuantities).reduce(
    (sum, quantity) => sum + quantity,
    0,
  );
  const singleItemCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const cartCount = singleItemCount + selectedBundleCount * 3;
  const singleItemsSubtotal = products.reduce(
    (sum, product) => sum + (cart[product.id] || 0) * product.price,
    0,
  );
  const bundleTotals = bundleOffers.reduce(
    (totals, bundle, index) => {
      const quantity = bundleQuantities[getBundleKey(bundle, index)] || 0;
      return {
        subtotal:
          totals.subtotal +
          quantity * (bundle.originalPrice ?? storefrontContent.bundleOriginalPrice),
        total: totals.total + quantity * (bundle.price ?? storefrontContent.bundlePrice),
      };
    },
    { subtotal: 0, total: 0 },
  );
  const bundleSavings = bundleTotals.subtotal - bundleTotals.total;
  const cartSubtotal = singleItemsSubtotal + bundleTotals.subtotal;
  const cartTotal = singleItemsSubtotal + bundleTotals.total;
  const deliveryFee =
    cartTotal === 0 || cartTotal > storefrontContent.freeDeliveryThreshold
      ? 0
      : storefrontContent.deliveryFee;
  const grandTotal = cartTotal + deliveryFee;
  const isCodEligible = cartTotal >= storefrontContent.codMinimum;

  useEffect(() => {
    if (!isCodEligible && paymentMethod === "cod") {
      setPaymentMethod("upi_now");
    }
  }, [isCodEligible, paymentMethod]);

  const bundledQuantityForProduct = (productId: number, quantities = bundleQuantities) =>
    bundleOffers.reduce(
      (total, bundle, index) =>
        total +
        bundle.productIds.filter((includedId) => includedId === productId).length *
          (quantities[getBundleKey(bundle, index)] || 0),
      0,
    );

  const updateCart = (id: number, amount: number) => {
    setCart((current) => {
      const currentQuantity = current[id] || 0;
      const productStock = products.find((product) => product.id === id)?.stock;
      const requestedQuantity = currentQuantity + amount;
      const availableStock =
        productStock === undefined
          ? Number.POSITIVE_INFINITY
          : Math.max(0, productStock - bundledQuantityForProduct(id));
      const next =
        amount > 0 ? Math.min(availableStock, requestedQuantity) : Math.max(0, requestedQuantity);
      const updated = { ...current, [id]: next };
      if (next === 0) delete updated[id];
      return updated;
    });
  };

  const updateBundle = (bundleKey: string, amount: number) => {
    const bundleIndex = bundleOffers.findIndex(
      (bundle, index) => getBundleKey(bundle, index) === bundleKey,
    );
    const bundle = bundleOffers[bundleIndex];
    if (!bundle) return;
    const currentQuantity = bundleQuantities[bundleKey] || 0;
    const nextQuantity = Math.max(0, currentQuantity + amount);
    if (nextQuantity > currentQuantity) {
      const nextQuantities = { ...bundleQuantities, [bundleKey]: nextQuantity };
      const fitsStock = bundle.productIds.every((productId) => {
        const product = products.find((item) => item.id === productId);
        if (!product) return false;
        if (product.stock === undefined) return true;
        return (
          (cart[productId] || 0) + bundledQuantityForProduct(productId, nextQuantities) <=
          product.stock
        );
      });
      if (!fitsStock) return;
    }
    setBundleQuantities((current) => {
      const next = Math.max(0, (current[bundleKey] || 0) + amount);
      const updated = { ...current, [bundleKey]: next };
      if (next === 0) delete updated[bundleKey];
      return updated;
    });
  };

  const clearBundle = (bundleKey: string) => {
    setBundleQuantities((current) => {
      const updated = { ...current };
      delete updated[bundleKey];
      return updated;
    });
  };

  const goHome = (scrollToCategories = false) => {
    setActivePage({ type: "home" });
    setQuery("");
    setActivePanel(null);
    window.requestAnimationFrame(() => {
      if (scrollToCategories) {
        document
          .getElementById("categories")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  const openPricePage = (price: 199 | 99 | 79 | 49) => {
    setActivePage({ type: "price", price, category: "All" });
    setQuery("");
    setActivePanel(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCategoryPage = (category: string) => {
    setActivePage({ type: "category", category, filter: "All" });
    setQuery("");
    setActivePanel(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openBundlesPage = () => {
    setActivePage({ type: "bundles", category: "All" });
    setQuery("");
    setActivePanel(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openProductPage = (productId: number) => {
    const returnTo: BrowsePage =
      activePage.type === "product" || activePage.type === "checkout"
        ? activePage.returnTo
        : activePage;
    setActivePage({ type: "product", productId, returnTo });
    setActiveProductSlide(0);
    setActivePanel(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCheckoutPage = () => {
    const returnTo: BrowsePage =
      activePage.type === "product" || activePage.type === "checkout"
        ? activePage.returnTo
        : activePage;
    setAccountForm((current) => ({
      ...current,
      locality: current.locality || selectedLocation.name,
    }));
    setCheckoutStep("address");
    setIsEditingCheckoutAddress(false);
    setPlacedOrder(null);
    setOrderError("");
    setActivePanel(null);
    setActivePage({ type: "checkout", returnTo });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startOtpVerification = async (
    target: "account" | "signin" | "address",
  ): Promise<boolean> => {
    const email = (target === "address" ? verifiedEmail || accountForm.email : accountForm.email)
      .trim()
      .toLowerCase();
    const emailSuggestion = getEmailDomainSuggestion(email);
    if (emailSuggestion) {
      setOtpFlow(target);
      setOtpError(`Did you mean ${emailSuggestion}? Check and correct the email address.`);
      setAccountForm((current) => ({ ...current, email }));
      return false;
    }
    if (!isValidEmailAddress(email)) {
      setOtpFlow(target);
      setOtpError("Enter a valid email address before requesting a verification code.");
      return false;
    }
    setOtpFlow(target);
    setOtpEmail(email);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpError("");
    setOtpTimer(0);
    setCustomerError("");
    setIsSendingOtp(true);
    try {
      const intent = target === "signin" || target === "address" ? "signin" : "signup";
      const result = await postOtpApi("send", { email, intent });
      if (result.sent !== true) {
        throw new Error("The email verification API did not confirm delivery.");
      }
      setOtpTimer(60);
      window.requestAnimationFrame(() => otpInputRefs.current[0]?.focus());
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "The verification email could not be sent.";
      if (target === "account" || target === "signin") {
        setOtpFlow(null);
        setCustomerError(message);
      } else {
        setOtpError(message);
      }
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  };

  const signInWithGoogle = async () => {
    if (!firebaseAuth || !firebaseDb) {
      setCustomerError("Google sign-in is not configured. Please try again later.");
      return;
    }

    setIsSigningInWithGoogle(true);
    setCustomerError("");
    try {
      const result = await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
      let profileSnapshot;
      try {
        profileSnapshot = await getDoc(doc(firebaseDb, "users", result.user.uid));
      } catch (error) {
        await signOut(firebaseAuth);
        throw error;
      }

      if (!profileSnapshot.exists()) {
        if (getAdditionalUserInfo(result)?.isNewUser) {
          await deleteUser(result.user);
        } else {
          await signOut(firebaseAuth);
        }
        throw new Error(
          "No existing customer account was found for this Google account. Please register first.",
        );
      }

      const profile = profileSnapshot.data();
      if (typeof profile.locality === "string" && typeof profile.pin === "string") {
        syncCustomerLocation(profile.locality, profile.pin);
      }
      setAccountForm((current) => ({
        ...current,
        name: typeof profile.name === "string" ? profile.name : current.name,
        email:
          typeof profile.email === "string" ? profile.email : (result.user.email ?? current.email),
        phone: typeof profile.phone === "string" ? profile.phone : current.phone,
        locality: typeof profile.locality === "string" ? profile.locality : current.locality,
        houseNo: typeof profile.houseNo === "string" ? profile.houseNo : current.houseNo,
        street: typeof profile.street === "string" ? profile.street : current.street,
        landmark: typeof profile.landmark === "string" ? profile.landmark : current.landmark,
      }));
      setCustomerId(result.user.uid);
      setVerifiedEmail(result.user.email ?? "");
      setAccountCreated(true);
      setCustomerError("");
    } catch (error) {
      if (
        error instanceof FirebaseError &&
        error.code === "auth/account-exists-with-different-credential"
      ) {
        const googleCredential = GoogleAuthProvider.credentialFromError(error);
        const email = error.customData?.email;
        if (googleCredential && typeof email === "string") {
          setAccountForm((current) => ({ ...current, email }));
          const codeSent = await startOtpVerification("signin");
          if (codeSent) setPendingGoogleCredential(googleCredential);
          return;
        }
        setCustomerError(
          "This Google account is already registered. Sign in with your email code.",
        );
        return;
      }

      const message =
        error instanceof FirebaseError && error.code === "auth/operation-not-allowed"
          ? "Google sign-in is not enabled for this Firebase project. Enable Google in Firebase Authentication."
          : error instanceof FirebaseError && error.code === "auth/unauthorized-domain"
            ? "This site domain is not authorized for Google sign-in. Add it to Firebase Authentication's authorized domains."
            : error instanceof FirebaseError && error.code === "auth/popup-closed-by-user"
              ? "Google sign-in was canceled."
              : error instanceof FirebaseError && error.code === "auth/popup-blocked"
                ? "Your browser blocked the Google sign-in popup. Allow popups and try again."
                : error instanceof Error
                  ? error.message
                  : "Could not sign in with Google.";
      setCustomerError(message);
    } finally {
      setIsSigningInWithGoogle(false);
    }
  };

  const cancelOtpVerification = () => {
    setOtpFlow(null);
    setOtpError("");
    setPendingGoogleCredential(null);
  };

  const resendOtp = () => {
    if (otpFlow) void startOtpVerification(otpFlow);
  };

  const handleCustomerSignOut = async (): Promise<boolean> => {
    if (!firebaseAuth) {
      setCustomerError("Customer sign-out is not configured. Please reload and try again.");
      setActivePanel("account");
      return false;
    }
    try {
      await signOut(firebaseAuth);
      setCustomerError("");
      setActivePanel(null);
      return true;
    } catch (error) {
      setCustomerError(error instanceof Error ? error.message : "Could not sign out.");
      setActivePanel("account");
      return false;
    }
  };

  const saveCustomerProfile = async (): Promise<boolean> => {
    const user = firebaseAuth?.currentUser;
    if (!user || !firebaseDb) {
      setCustomerError("Sign in before saving your customer details.");
      return false;
    }

    const area = serviceAreas.find((item) => item.name === accountForm.locality);
    if (!area) {
      setCustomerError("Select a valid delivery area before saving your details.");
      return false;
    }

    const name = capitalizeWords(accountForm.name);
    const houseNo = capitalizeWords(accountForm.houseNo);
    const street = capitalizeWords(accountForm.street);
    const landmark = capitalizeWords(accountForm.landmark);
    const profile = {
      name,
      phone: accountForm.phone,
      locality: area.name,
      pin: area.pin,
      houseNo,
      street,
      landmark,
      addressLine: capitalizeWords(`${houseNo}, ${street}, Landmark: ${landmark}`),
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(doc(firebaseDb, "users", user.uid), profile);
      setAccountForm((current) => ({
        ...current,
        name: profile.name,
        phone: profile.phone,
        locality: profile.locality,
        houseNo: profile.houseNo,
        street: profile.street,
        landmark: profile.landmark,
        email: user.email ?? current.email,
      }));
      syncCustomerLocation(profile.locality, profile.pin);
      setCustomerError("");
      return true;
    } catch (error) {
      setCustomerError(
        error instanceof Error ? error.message : "Customer details could not be saved.",
      );
      return false;
    }
  };

  const finalizeOrderPlacement = async () => {
    if (cartCount === 0) return;
    const hasMissingBundle = Object.entries(bundleQuantities).some(
      ([bundleKey, quantity]) =>
        quantity > 0 &&
        !bundleOffers.some((bundle, index) => getBundleKey(bundle, index) === bundleKey),
    );
    if (hasMissingBundle) {
      setOrderError(
        "A bundle in your cart is no longer available. Remove it before placing the order.",
      );
      return;
    }
    const hasMissingProduct =
      Object.entries(cart).some(
        ([id, quantity]) => quantity > 0 && !products.some((product) => product.id === Number(id)),
      ) ||
      Object.entries(bundleQuantities).some(([bundleKey, quantity]) => {
        const bundle = bundleOffers.find((item, index) => getBundleKey(item, index) === bundleKey);
        return (
          quantity > 0 &&
          Boolean(bundle?.productIds.some((id) => !products.some((product) => product.id === id)))
        );
      });
    if (hasMissingProduct) {
      setOrderError(
        "A product in your cart is no longer available. Remove it before placing the order.",
      );
      return;
    }
    const unavailableProducts = products.filter((product) => {
      if (product.stock === undefined) return false;
      const requestedQuantity = (cart[product.id] || 0) + bundledQuantityForProduct(product.id);
      return requestedQuantity > product.stock;
    });
    if (unavailableProducts.length) {
      setOrderError(
        `Stock changed for ${unavailableProducts.map((product) => product.name).join(", ")}. Update your cart before placing the order.`,
      );
      return;
    }
    const area =
      serviceAreas.find((item) => item.name === accountForm.locality) || selectedLocation;
    const customerName = capitalizeWords(accountForm.name);
    const addressLine = capitalizeWords(
      `${accountForm.houseNo}, ${accountForm.street}, Landmark: ${accountForm.landmark}`,
    );
    const orderCode = `JG-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderItems: StoreOrder["items"] = products
      .filter((product) => cart[product.id])
      .map((product) => ({
        productId: product.id,
        name: product.name,
        quantity: cart[product.id],
        unitPrice: product.price,
      }));
    Object.entries(bundleQuantities).forEach(([bundleKey, quantity]) => {
      const bundle = bundleOffers.find((item, index) => getBundleKey(item, index) === bundleKey);
      if (!bundle) return;
      bundle.productIds.forEach((productId) => {
        const product = products.find((item) => item.id === productId);
        if (!product) return;
        orderItems.push({
          productId: product.id,
          name: product.name,
          quantity: Number(quantity),
          unitPrice: (bundle.price ?? storefrontContent.bundlePrice) / bundle.productIds.length,
        });
      });
    });
    setOrderError("");
    if (firebaseDb) {
      const authenticatedCustomer = firebaseAuth?.currentUser;
      if (
        !authenticatedCustomer ||
        !customerId ||
        authenticatedCustomer.uid !== customerId ||
        !accountCreated
      ) {
        setOrderError("Please sign in or register before placing an order.");
        setCustomerError("Please sign in or register before placing an order.");
        setActivePanel("account");
        return;
      }
      try {
        await saveStoreOrder(firebaseDb, {
          orderId: orderCode,
          customerId: authenticatedCustomer.uid,
          name: customerName,
          email: authenticatedCustomer.email ?? accountForm.email,
          phone: accountForm.phone,
          locality: area.name,
          pin: area.pin,
          addressLine,
          paymentMethod: !isCodEligible && paymentMethod === "cod" ? "upi_now" : paymentMethod,
          paymentStatus: "pending",
          status: "new",
          deliveryStatus: "pending",
          items: orderItems,
          itemCount: cartCount,
          total: grandTotal,
          savings: bundleSavings,
        });
      } catch (error) {
        setOrderError(
          error instanceof Error
            ? error.message
            : "The order could not be saved. Please try again.",
        );
        return;
      }
    }
    setSelectedLocation(area);
    setPlacedOrder({
      orderId: orderCode,
      name: customerName,
      phone: accountForm.phone,
      locality: area.name,
      pin: area.pin,
      addressLine,
      paymentMethod: !isCodEligible && paymentMethod === "cod" ? "upi_now" : paymentMethod,
      itemCount: cartCount,
      total: grandTotal,
      savings: bundleSavings,
    });
    setCart({});
    setBundleQuantities({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddressStepSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (cartCount === 0) return;
    const authenticatedCustomer = firebaseAuth?.currentUser;
    if (
      !authenticatedCustomer ||
      !customerId ||
      authenticatedCustomer.uid !== customerId ||
      !accountCreated
    ) {
      setCustomerError(
        "Please sign in or register with your verified customer account before checkout.",
      );
      setActivePanel("account");
      return;
    }
    setIsEditingCheckoutAddress(false);
    setOrderError("");
    setCheckoutStep("payment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePaymentSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await finalizeOrderPlacement();
  };

  const handleVerifyOtp = async (event: FormEvent) => {
    event.preventDefault();
    const enteredOtp = otpDigits.join("");
    if (enteredOtp.length !== 6) {
      setOtpError("Please enter all six digits of the code.");
      return;
    }
    if (!firebaseAuth || !firebaseDb || !otpFlow) {
      setOtpError("Firebase customer accounts are not configured. Please try again later.");
      return;
    }
    const target = otpFlow;
    if (
      target === "address" &&
      savedCustomerAddressOptions.length >= MAX_SAVED_CUSTOMER_ADDRESSES
    ) {
      setOtpError(`You can save up to ${MAX_SAVED_CUSTOMER_ADDRESSES} delivery addresses.`);
      return;
    }
    setIsVerifyingOtp(true);
    setOtpError("");
    try {
      const result = await postOtpApi("verify", {
        email: otpEmail,
        code: enteredOtp,
        intent: target === "signin" || target === "address" ? "signin" : "signup",
      });
      if (typeof result.customToken !== "string") {
        throw new Error("The email verification API returned an invalid sign-in token.");
      }
      if (target === "address") {
        const currentUser = firebaseAuth.currentUser;
        if (
          !customerId ||
          !currentUser ||
          currentUser.uid !== customerId ||
          currentUser.email?.toLowerCase() !== otpEmail
        ) {
          throw new Error(
            "Sign in to the matching customer account before confirming this address.",
          );
        }
        const credential = await signInWithCustomToken(firebaseAuth, result.customToken);
        const user = credential.user;
        if (user.uid !== customerId) {
          throw new Error("The verified email does not match the signed-in customer account.");
        }
        if (!pendingLocation) {
          throw new Error("Choose a delivery PIN before confirming the new address.");
        }
        const houseNo = capitalizeWords(newCustomerAddress.houseNo);
        const street = capitalizeWords(newCustomerAddress.street);
        const landmark = capitalizeWords(newCustomerAddress.landmark);
        if (houseNo.length < 1 || street.length < 2 || landmark.length < 2) {
          throw new Error("Complete the new address details before confirming.");
        }
        const addressLine = capitalizeWords(`${houseNo}, ${street}, Landmark: ${landmark}`);
        const addressToSave: CustomerSavedAddress = {
          id: "new-address",
          customerId,
          locality: pendingLocation.name,
          pin: pendingLocation.pin,
          houseNo,
          street,
          landmark,
          addressLine,
          createdAt: null,
        };
        const optionsWithNewAddress = mergeCustomerAddressOptions(currentProfileAddress, [
          ...savedCustomerAddresses,
          addressToSave,
        ]);
        if (optionsWithNewAddress.length === savedCustomerAddressOptions.length) {
          throw new Error("This delivery address is already saved.");
        }
        if (optionsWithNewAddress.length > MAX_SAVED_CUSTOMER_ADDRESSES) {
          throw new Error(`You can save up to ${MAX_SAVED_CUSTOMER_ADDRESSES} delivery addresses.`);
        }

        const profileRef = doc(firebaseDb, "users", customerId);
        const profileSnapshot = await getDoc(profileRef);
        if (!profileSnapshot.exists()) {
          throw new Error("The customer profile could not be found. Sign in again.");
        }
        const profile = profileSnapshot.data();
        const primaryAddressRef = doc(firebaseDb, "customerAddresses", `${customerId}_primary`);
        const primaryAddressSnapshot = await getDoc(primaryAddressRef);
        const availableAddressSlot = [2, 3].find(
          (slot) =>
            !savedCustomerAddresses.some((address) => address.id === `${customerId}_${slot}`),
        );
        if (!availableAddressSlot) {
          throw new Error(`You can save up to ${MAX_SAVED_CUSTOMER_ADDRESSES} delivery addresses.`);
        }
        const batch = writeBatch(firebaseDb);
        const newlySavedAddresses: CustomerSavedAddress[] = [];
        if (
          !primaryAddressSnapshot.exists() &&
          typeof profile.locality === "string" &&
          typeof profile.pin === "string" &&
          typeof profile.houseNo === "string" &&
          typeof profile.street === "string" &&
          typeof profile.landmark === "string"
        ) {
          const primaryAddressLine =
            typeof profile.addressLine === "string"
              ? profile.addressLine
              : `${profile.houseNo}, ${profile.street}, Landmark: ${profile.landmark}`;
          batch.set(primaryAddressRef, {
            customerId,
            locality: profile.locality,
            pin: profile.pin,
            houseNo: profile.houseNo,
            street: profile.street,
            landmark: profile.landmark,
            addressLine: primaryAddressLine,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          newlySavedAddresses.push({
            id: `${customerId}_primary`,
            customerId,
            locality: profile.locality,
            pin: profile.pin,
            houseNo: profile.houseNo,
            street: profile.street,
            landmark: profile.landmark,
            addressLine: primaryAddressLine,
            createdAt: null,
          });
        }
        const addressRef = doc(
          firebaseDb,
          "customerAddresses",
          `${customerId}_${availableAddressSlot}`,
        );
        const newAddressRecord: CustomerSavedAddress = {
          ...addressToSave,
          id: `${customerId}_${availableAddressSlot}`,
        };
        batch.set(addressRef, {
          customerId,
          locality: pendingLocation.name,
          pin: pendingLocation.pin,
          houseNo,
          street,
          landmark,
          addressLine,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        newlySavedAddresses.push(newAddressRecord);
        batch.update(profileRef, {
          locality: pendingLocation.name,
          pin: pendingLocation.pin,
          houseNo,
          street,
          landmark,
          addressLine,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        setSavedCustomerAddresses((current) => {
          const addressesById = new Map(current.map((address) => [address.id, address]));
          newlySavedAddresses.forEach((address) => {
            if (!addressesById.has(address.id)) addressesById.set(address.id, address);
          });
          return Array.from(addressesById.values());
        });

        setAccountForm((current) => ({
          ...current,
          locality: pendingLocation.name,
          houseNo,
          street,
          landmark,
        }));
        syncCustomerLocation(pendingLocation.name, pendingLocation.pin);
        setCustomerAddressMode("saved");
        setCustomerAddressError("");
        setShowLocationModal(false);
        setOtpFlow(null);
        return;
      }
      const credential = await signInWithCustomToken(firebaseAuth, result.customToken);
      if (target === "signin") {
        let profileSnapshot;
        try {
          profileSnapshot = await getDoc(doc(firebaseDb, "users", credential.user.uid));
        } catch (error) {
          await signOut(firebaseAuth);
          setPendingGoogleCredential(null);
          throw error;
        }
        if (!profileSnapshot.exists()) {
          await signOut(firebaseAuth);
          setPendingGoogleCredential(null);
          throw new Error(
            "No existing customer account was found for this email. Create an account first.",
          );
        }
        let googleLinkError = "";
        if (pendingGoogleCredential) {
          try {
            await linkWithCredential(credential.user, pendingGoogleCredential);
          } catch (error) {
            const details = error instanceof Error ? ` Details: ${error.message}` : "";
            googleLinkError = `Email sign-in succeeded, but Google could not be linked. Continue signing in with your email code.${details}`;
          } finally {
            setPendingGoogleCredential(null);
          }
        }
        const profile = profileSnapshot.data();
        if (typeof profile.locality === "string" && typeof profile.pin === "string") {
          syncCustomerLocation(profile.locality, profile.pin);
        }
        setAccountForm((current) => ({
          ...current,
          name: typeof profile.name === "string" ? profile.name : current.name,
          email: typeof profile.email === "string" ? profile.email : otpEmail,
          phone: typeof profile.phone === "string" ? profile.phone : current.phone,
          locality: typeof profile.locality === "string" ? profile.locality : current.locality,
          houseNo: typeof profile.houseNo === "string" ? profile.houseNo : current.houseNo,
          street: typeof profile.street === "string" ? profile.street : current.street,
          landmark: typeof profile.landmark === "string" ? profile.landmark : current.landmark,
        }));
        setCustomerId(credential.user.uid);
        setVerifiedEmail(otpEmail);
        setAccountCreated(true);
        setCustomerError(googleLinkError);
        setOtpFlow(null);
        return;
      }
      const area =
        serviceAreas.find((item) => item.name === accountForm.locality) || selectedLocation;
      const name = capitalizeWords(accountForm.name);
      const houseNo = capitalizeWords(accountForm.houseNo);
      const street = capitalizeWords(accountForm.street);
      const landmark = capitalizeWords(accountForm.landmark);
      const addressLine = capitalizeWords(`${houseNo}, ${street}, Landmark: ${landmark}`);
      const profileRef = doc(firebaseDb, "users", credential.user.uid);
      const existingProfile = await getDoc(profileRef);
      const createdAt = existingProfile.data()?.createdAt;
      const profile = {
        name,
        email: otpEmail,
        phone: accountForm.phone,
        locality: area.name,
        pin: area.pin,
        houseNo,
        street,
        landmark,
        addressLine,
        createdAt: createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (existingProfile.exists()) {
        await setDoc(profileRef, profile, { merge: true });
      } else {
        const batch = writeBatch(firebaseDb);
        batch.set(profileRef, profile);
        batch.set(doc(firebaseDb, "adminNotifications", `signup_${credential.user.uid}`), {
          type: "customer_signup",
          customerId: credential.user.uid,
          createdAt: serverTimestamp(),
          readBy: [],
        });
        await batch.commit();
      }
      setAccountForm((current) => ({ ...current, email: otpEmail, locality: area.name }));
      syncCustomerLocation(area.name, area.pin);
      setCustomerId(credential.user.uid);
      setVerifiedEmail(otpEmail);
      setAccountCreated(true);
      setCustomerError("");
      setOtpFlow(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The code could not be verified.";
      if (
        target === "account" &&
        message.startsWith("An account with this email already exists.")
      ) {
        setOtpFlow(null);
        setCustomerError(message);
      } else if (target === "address" && message.includes("Missing or insufficient permissions")) {
        setOtpError(
          "Your email was verified, but Firestore denied the address save. Refresh your session and confirm the latest customerAddresses rules are deployed to this Firebase project.",
        );
      } else {
        setOtpError(message);
      }
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const goBackFromProduct = () => {
    if (activePage.type === "product") {
      setActivePage(activePage.returnTo);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      goHome();
    }
  };

  const getSceneImageForCategory = (category: string) => {
    if (
      category === "Gifts" ||
      category === "Stationery" ||
      category === "Fancy Items" ||
      category === "Decorations"
    ) {
      return "/store-hero-gifts.png";
    }
    if (category === "Pooja Store" || category === "Organic Products") {
      return "/store-hero-pooja.png";
    }
    return "/store-hero.png";
  };

  const activeCategoryName = activePage.type === "category" ? activePage.category : null;
  const browsePage: BrowsePage =
    activePage.type === "product" || activePage.type === "checkout"
      ? activePage.returnTo
      : activePage;

  return {
    query,
    setQuery,
    activePage,
    setActivePage,
    activePanel,
    setActivePanel,
    activeBanner,
    setActiveBanner,
    activeProductSlide,
    setActiveProductSlide,
    bundleQuantities,
    setBundleQuantities,
    cart,
    setCart,
    accountCreated,
    setAccountCreated,
    customerId,
    customerError,
    setCustomerError,
    customerOrders,
    isLoadingCustomerOrders,
    customerOrdersError,
    customerNotifications,
    customerNotificationsError,
    savedCustomerAddresses,
    savedCustomerAddressOptions,
    isLoadingCustomerAddresses,
    customerAddressError,
    setCustomerAddressError,
    accountForm,
    setAccountForm,
    whatsappNumber,
    setWhatsappNumber,
    whatsappJoined,
    setWhatsappJoined,
    selectedLocation,
    setSelectedLocation,
    showLocationModal,
    setShowLocationModal,
    locationQuery,
    setLocationQuery,
    pendingLocation,
    setPendingLocation,
    showLocationDropdown,
    setShowLocationDropdown,
    customerAddressMode,
    setCustomerAddressMode,
    newCustomerAddress,
    setNewCustomerAddress,
    isSavingCustomerAddress,
    checkoutStep,
    setCheckoutStep,
    isEditingCheckoutAddress,
    setIsEditingCheckoutAddress,
    paymentMethod,
    setPaymentMethod,
    selectedUpiApp,
    setSelectedUpiApp,
    upiId,
    setUpiId,
    placedOrder,
    setPlacedOrder,
    otpFlow,
    setOtpFlow,
    otpEmail,
    otpDigits,
    setOtpDigits,
    otpError,
    setOtpError,
    otpTimer,
    setOtpTimer,
    isSigningInWithGoogle,
    isGoogleLinkingPending: pendingGoogleCredential !== null,
    verifiedEmail,
    isSendingOtp,
    isVerifyingOtp,
    otpInputRefs,
    searchTerm,
    homeProducts,
    innerProducts,
    visibleBundles,
    bundleIncludedProducts,
    selectedProduct,
    relatedProducts,
    youMayAlsoLikeProducts,
    filteredLocations,
    openLocationPopup,
    confirmLocationSelection,
    beginAddingCustomerAddress,
    chooseNewCustomerLocation,
    selectSavedCustomerAddress,
    chooseCheckoutAddress,
    markCustomerNotificationRead,
    selectedBundleCount,
    singleItemCount,
    cartCount,
    singleItemsSubtotal,
    bundleSavings,
    cartSubtotal,
    cartTotal,
    deliveryFee,
    grandTotal,
    isCodEligible,
    handleCustomerSignOut,
    saveCustomerProfile,
    updateCart,
    updateBundle,
    clearBundle,
    goHome,
    openPricePage,
    openCategoryPage,
    openBundlesPage,
    openProductPage,
    openCheckoutPage,
    startOtpVerification,
    signInWithGoogle,
    cancelOtpVerification,
    resendOtp,
    finalizeOrderPlacement,
    handleAddressStepSubmit,
    handlePaymentSubmit,
    handleVerifyOtp,
    goBackFromProduct,
    getSceneImageForCategory,
    activeCategoryName,
    browsePage,
    products,
    categories,
    bundleOffers,
    bannerImages,
    serviceAreas,
    storefrontContent,
    catalogError,
    orderError,
    setOrderError,
  };
}
