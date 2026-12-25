import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  type DocumentData,
  type Firestore,
  type Unsubscribe,
  where,
  writeBatch,
} from "firebase/firestore";
import type { StoreOrder } from "../types/store";

export type StoreDocument = {
  id: string;
  data: DocumentData;
};

export function subscribeToCollection(
  db: Firestore,
  collectionName: string,
  onData: (documents: StoreDocument[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, collectionName),
    (snapshot) => {
      onData(
        snapshot.docs.map((snapshotDocument) => ({
          id: snapshotDocument.id,
          data: snapshotDocument.data(),
        })),
      );
    },
    onError,
  );
}

export function subscribeToCustomerOrders(
  db: Firestore,
  customerId: string,
  onData: (documents: StoreDocument[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, "orders"), where("customerId", "==", customerId)),
    (snapshot) => {
      onData(
        snapshot.docs.map((snapshotDocument) => ({
          id: snapshotDocument.id,
          data: snapshotDocument.data(),
        })),
      );
    },
    onError,
  );
}

export function subscribeToCustomerNotifications(
  db: Firestore,
  customerId: string,
  onData: (documents: StoreDocument[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(
      collection(db, "customerNotifications"),
      where("customerId", "==", customerId),
    ),
    (snapshot) => {
      onData(
        snapshot.docs.map((notification) => ({
          id: notification.id,
          data: notification.data(),
        })),
      );
    },
    onError,
  );
}

export function subscribeToCustomerAddresses(
  db: Firestore,
  customerId: string,
  onData: (documents: StoreDocument[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, "customerAddresses"), where("customerId", "==", customerId)),
    (snapshot) => {
      onData(
        snapshot.docs.map((snapshotDocument) => ({
          id: snapshotDocument.id,
          data: snapshotDocument.data(),
        })),
      );
    },
    onError,
  );
}

export function subscribeToStorefrontContent(
  db: Firestore,
  onData: (data: DocumentData | undefined) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, "settings", "storefront"),
    (snapshot) => onData(snapshot.exists() ? snapshot.data() : undefined),
    onError,
  );
}

export async function saveStoreOrder(
  db: Firestore,
  order: Omit<StoreOrder, "id" | "createdAt" | "customerId"> & { customerId: string },
): Promise<string> {
  const orderRef = doc(collection(db, "orders"));
  const batch = writeBatch(db);
  batch.set(orderRef, {
    ...order,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, "adminNotifications", `order_${orderRef.id}`), {
    type: "new_order",
    customerId: order.customerId,
    orderDocId: orderRef.id,
    createdAt: serverTimestamp(),
    readBy: [],
  });
  await batch.commit();
  return orderRef.id;
}
