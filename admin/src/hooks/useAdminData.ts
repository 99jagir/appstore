import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, Timestamp, type DocumentData } from "firebase/firestore";
import { defaultStorefrontContent } from "../../../src/data/store";
import type {
  BundleOffer,
  CustomerSavedAddress,
  Product,
  ServiceArea,
  StoreCustomer,
  StoreBanner,
  StoreCategory,
  StoreOrder,
  StorefrontContent,
} from "../../../src/types/store";
import { firebaseDb } from "../lib/firebase";

export type AdminNotification = {
  id: string;
  type: "customer_signup" | "new_order";
  customerId: string;
  orderDocId?: string;
  createdAt: Timestamp | null;
  readBy: string[];
};

function parseAdminNotification(id: string, data: DocumentData): AdminNotification | null {
  const type = data.type;
  const customerId = data.customerId;
  if (
    (type !== "customer_signup" && type !== "new_order") ||
    typeof customerId !== "string" ||
    (type === "new_order" && typeof data.orderDocId !== "string")
  ) {
    return null;
  }

  const notification: AdminNotification = {
    id,
    type,
    customerId,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    readBy: Array.isArray(data.readBy)
      ? data.readBy.filter((value: unknown): value is string => typeof value === "string")
      : [],
  };
  if (type === "new_order") notification.orderDocId = data.orderDocId;
  return notification;
}

function parseCustomerAddress(id: string, data: DocumentData): CustomerSavedAddress {
  if (
    typeof data.customerId !== "string" ||
    typeof data.locality !== "string" ||
    typeof data.pin !== "string" ||
    typeof data.houseNo !== "string" ||
    typeof data.street !== "string" ||
    typeof data.landmark !== "string" ||
    typeof data.addressLine !== "string"
  ) {
    throw new Error(`Customer address "${id}" has invalid data.`);
  }
  return {
    id,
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

export function useAdminData(enabled: boolean) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [bundles, setBundles] = useState<BundleOffer[]>([]);
  const [banners, setBanners] = useState<StoreBanner[]>([]);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [customers, setCustomers] = useState<StoreCustomer[]>([]);
  const [customerAddresses, setCustomerAddresses] = useState<CustomerSavedAddress[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [content, setContent] = useState<StorefrontContent>(defaultStorefrontContent);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled || !firebaseDb) return;
    let remainingSnapshots = 10;
    const finishLoading = () => {
      remainingSnapshots -= 1;
      if (remainingSnapshots === 0) setLoading(false);
    };
    const handleError = (source: string) => (reason: Error) => {
      const permissionDenied = "code" in reason && reason.code === "permission-denied";
      setError(
        `${source}: ${reason.message}${
          permissionDenied
            ? " Publish the latest firestore.rules to the same Firebase project, then reload the admin app."
            : ""
        }`,
      );
      setLoading(false);
    };
    const subscriptions = [
      onSnapshot(
        collection(firebaseDb, "products"),
        (snapshot) => {
          setProducts(
            snapshot.docs.map(
              (item) =>
                ({
                  ...item.data(),
                  id: Number(item.data().id ?? item.id),
                }) as Product,
            ),
          );
          finishLoading();
        },
        handleError("products"),
      ),
      onSnapshot(
        collection(firebaseDb, "categories"),
        (snapshot) => {
          setCategories(
            snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as StoreCategory),
          );
          finishLoading();
        },
        handleError("categories"),
      ),
      onSnapshot(
        collection(firebaseDb, "bundles"),
        (snapshot) => {
          setBundles(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as BundleOffer));
          finishLoading();
        },
        handleError("bundles"),
      ),
      onSnapshot(
        collection(firebaseDb, "banners"),
        (snapshot) => {
          setBanners(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as StoreBanner));
          finishLoading();
        },
        handleError("banners"),
      ),
      onSnapshot(
        collection(firebaseDb, "serviceAreas"),
        (snapshot) => {
          setServiceAreas(
            snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as ServiceArea),
          );
          finishLoading();
        },
        handleError("service areas"),
      ),
      onSnapshot(
        collection(firebaseDb, "orders"),
        (snapshot) => {
          setOrders(
            snapshot.docs.map(
              (item) =>
                ({
                  ...item.data(),
                  id: item.id,
                }) as StoreOrder,
            ),
          );
          finishLoading();
        },
        handleError("orders"),
      ),
      onSnapshot(
        collection(firebaseDb, "users"),
        (snapshot) => {
          setCustomers(
            snapshot.docs.map(
              (item) =>
                ({
                  ...item.data(),
                  id: item.id,
                }) as StoreCustomer,
            ),
          );
          finishLoading();
        },
        handleError("customers"),
      ),
      onSnapshot(
        collection(firebaseDb, "customerAddresses"),
        (snapshot) => {
          try {
            setCustomerAddresses(
              snapshot.docs.map((item) => parseCustomerAddress(item.id, item.data())),
            );
            finishLoading();
          } catch (reason) {
            handleError("customer addresses")(
              reason instanceof Error ? reason : new Error("Invalid customer address data."),
            );
          }
        },
        handleError("customer addresses"),
      ),
      onSnapshot(
        collection(firebaseDb, "adminNotifications"),
        (snapshot) => {
          const parsed = snapshot.docs.map((item) => parseAdminNotification(item.id, item.data()));
          if (parsed.some((notification) => notification === null)) {
            handleError("notifications")(new Error("A notification record has invalid data."));
            return;
          }
          setNotifications(
            parsed.filter(
              (notification): notification is AdminNotification => notification !== null,
            ),
          );
          finishLoading();
        },
        handleError("notifications"),
      ),
      onSnapshot(
        doc(firebaseDb, "settings", "storefront"),
        (snapshot) => {
          setContent({
            ...defaultStorefrontContent,
            ...(snapshot.exists() ? snapshot.data() : {}),
          } as StorefrontContent);
          finishLoading();
        },
        handleError("store settings"),
      ),
    ];

    return () => subscriptions.forEach((unsubscribe) => unsubscribe());
  }, [enabled]);

  return {
    products,
    categories,
    bundles,
    banners,
    serviceAreas,
    orders,
    customers,
    customerAddresses,
    notifications,
    content,
    loading,
    error,
    setError,
  };
}
