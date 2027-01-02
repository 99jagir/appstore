import { useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { arrayUnion, doc, getDoc, Timestamp, updateDoc } from "firebase/firestore";
import { AnalyticsDashboard } from "./features/AnalyticsDashboard";
import { CategoryManagement } from "./features/CategoryManagement";
import { ContentManagement } from "./features/ContentManagement";
import { CustomerManagement } from "./features/CustomerManagement";
import { DeliveryManagement } from "./features/DeliveryManagement";
import { InventoryManagement } from "./features/InventoryManagement";
import { OrderManagement } from "./features/OrderManagement";
import { ProductManagement } from "./features/ProductManagement";
import { LoginScreen } from "./components/LoginScreen";
import { useAdminData, type AdminNotification } from "./hooks/useAdminData";
import { deleteCustomerAccount } from "./lib/customerDeletion";
import { firebaseAuth, firebaseDb, isFirebaseConfigured } from "./lib/firebase";
import { capitalizeWords } from "../../src/lib/textFormatting";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "content"
  | "orders"
  | "customers"
  | "inventory"
  | "delivery";

type NotificationTarget = {
  tab: "orders" | "customers";
  id: string;
  sequence: number;
};

const navigation: Array<{ id: AdminTab; label: string; icon: string }> = [
  { id: "overview", label: "Overview", icon: "◫" },
  { id: "products", label: "Products", icon: "▦" },
  { id: "categories", label: "Categories", icon: "◈" },
  { id: "content", label: "Store content", icon: "✦" },
  { id: "orders", label: "Orders", icon: "▤" },
  { id: "customers", label: "Customers", icon: "♙" },
  { id: "inventory", label: "Inventory", icon: "▣" },
  { id: "delivery", label: "Delivery", icon: "⌁" },
];

function formatNotificationTime(value: Timestamp | null) {
  return value ? value.toDate().toLocaleString() : "Time unavailable";
}

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [notificationTarget, setNotificationTarget] =
    useState<NotificationTarget | null>(null);
  const notificationTargetSequenceRef = useRef(0);
  const notificationTargetTimeoutRef = useRef<number | null>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notificationActionError, setNotificationActionError] = useState("");
  const notificationAnchorRef = useRef<HTMLDivElement>(null);
  const notificationPanelRef = useRef<HTMLElement>(null);
  const data = useAdminData(Boolean(user && isAuthorized));
  const notifications = [...data.notifications].sort(
    (left, right) => (right.createdAt?.toMillis() ?? 0) - (left.createdAt?.toMillis() ?? 0),
  );
  const unreadNotificationCount = data.notifications.filter(
    (notification) => !notification.readBy.includes(user?.uid ?? ""),
  ).length;

  useEffect(
    () => () => {
      if (notificationTargetTimeoutRef.current !== null) {
        window.clearTimeout(notificationTargetTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!isNotificationsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !notificationAnchorRef.current?.contains(event.target) &&
        !notificationPanelRef.current?.contains(event.target)
      ) {
        setIsNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsNotificationsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isNotificationsOpen]);

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobileNavOpen]);

  useEffect(() => {
    const auth = firebaseAuth;
    const db = firebaseDb;
    if (!auth || !db) {
      setAuthReady(true);
      return;
    }
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAuthorized(false);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      void getDoc(doc(db, "admins", currentUser.uid))
        .then((adminDocument) => {
          if (adminDocument.exists() && adminDocument.data().enabled === true) {
            setIsAuthorized(true);
            setAuthError("");
          } else {
            setIsAuthorized(false);
            setAuthError(
              "This account does not have admin access. Ask the Firebase project owner to authorize it.",
            );
            void signOut(auth);
          }
          setAuthReady(true);
        })
        .catch((error: unknown) => {
          setIsAuthorized(false);
          setAuthError(
            error instanceof Error ? error.message : "Admin access could not be verified.",
          );
          setAuthReady(true);
        });
    });
  }, []);

  const handleSignIn = async (email: string, password: string) => {
    if (!firebaseAuth) {
      setAuthError(
        "Firebase is not configured. Copy admin/.env.example to admin/.env and add your Firebase web app settings.",
      );
      return;
    }
    setAuthError("");
    try {
      await signInWithEmailAndPassword(firebaseAuth, email, password);
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error ? error.code : "";
      setAuthError(
        code === "auth/invalid-credential"
          ? "Email/password was not accepted. Confirm this is a Firebase Email/Password account in the configured project, then use Forgot password if needed."
          : error instanceof Error
            ? error.message
            : "Sign-in failed.",
      );
    }
  };

  const handlePasswordReset = async (email: string) => {
    if (!firebaseAuth) {
      throw new Error("Firebase is not configured. Add the web app settings to admin/.env.");
    }
    await sendPasswordResetEmail(firebaseAuth, email);
  };

  const openNotification = async (notification: AdminNotification) => {
    if (!firebaseDb || !user) return;
    setNotificationActionError("");
    try {
      if (!notification.readBy.includes(user.uid)) {
        await updateDoc(doc(firebaseDb, "adminNotifications", notification.id), {
          readBy: arrayUnion(user.uid),
        });
      }
      const targetTab =
        notification.type === "customer_signup" ? "customers" : "orders";
      const targetId =
        notification.type === "customer_signup"
          ? notification.customerId
          : notification.orderDocId;
      if (notificationTargetTimeoutRef.current !== null) {
        window.clearTimeout(notificationTargetTimeoutRef.current);
        notificationTargetTimeoutRef.current = null;
      }
      const sequence = ++notificationTargetSequenceRef.current;
      setNotificationTarget(
        targetId ? { tab: targetTab, id: targetId, sequence } : null,
      );
      if (targetId) {
        notificationTargetTimeoutRef.current = window.setTimeout(() => {
          setNotificationTarget((current) =>
            current?.sequence === sequence ? null : current,
          );
          notificationTargetTimeoutRef.current = null;
        }, 4500);
      }
      setActiveTab(targetTab);
      setIsNotificationsOpen(false);
    } catch (error) {
      setNotificationActionError(
        error instanceof Error ? error.message : "The notification could not be opened.",
      );
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="max-w-xl rounded-3xl border border-amber-200 bg-white p-8 shadow-xl shadow-slate-200/60">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            Firebase setup required
          </span>
          <h1 className="mt-5 text-3xl font-bold text-slate-900">Connect your store data</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Create a Firebase project, enable Email/Password Authentication and Firestore, then copy{" "}
            <code>admin/.env.example</code> to <code>admin/.env</code> and fill in the web app
            configuration. Storage is optional; keep <code>VITE_FIREBASE_STORAGE_ENABLED</code> set
            to <code>false</code> to use image URLs without creating a Storage bucket.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Publish the repository’s Firestore rules before signing in. Storage rules are needed
            only if you later enable Firebase Storage. The setup guide explains how to authorize
            your first administrator securely.
          </p>
        </section>
      </main>
    );
  }

  if (!authReady) {
    return (
      <main className="grid min-h-screen place-items-center text-sm font-semibold text-slate-500">
        Checking admin access…
      </main>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <LoginScreen
        error={authError}
        onSubmit={handleSignIn}
        onPasswordReset={handlePasswordReset}
      />
    );
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case "products":
        return <ProductManagement products={data.products} categories={data.categories} />;
      case "categories":
        return <CategoryManagement categories={data.categories} products={data.products} />;
      case "content":
        return (
          <ContentManagement
            content={data.content}
            banners={data.banners}
            bundles={data.bundles}
            serviceAreas={data.serviceAreas}
            products={data.products}
          />
        );
      case "orders":
        return (
          <OrderManagement
            orders={data.orders}
            highlightOrderId={
              notificationTarget?.tab === "orders" ? notificationTarget.id : null
            }
            highlightToken={notificationTarget?.sequence ?? 0}
          />
        );
      case "customers":
        return (
          <CustomerManagement
            customers={data.customers}
            addresses={data.customerAddresses}
            orders={data.orders}
            onDeleteCustomer={deleteCustomerAccount}
            highlightCustomerId={
              notificationTarget?.tab === "customers"
                ? notificationTarget.id
                : null
            }
            highlightToken={notificationTarget?.sequence ?? 0}
          />
        );
      case "inventory":
        return <InventoryManagement products={data.products} />;
      case "delivery":
        return <DeliveryManagement orders={data.orders} serviceAreas={data.serviceAreas} />;
      default:
        return (
          <AnalyticsDashboard
            products={data.products}
            orders={data.orders}
            categories={data.categories}
          />
        );
    }
  };

  return (
    <div className="admin-shell min-h-screen bg-[#f3fafa] text-[#163f43] lg:flex">
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      <aside
        id="admin-sidebar"
        aria-label="Admin navigation"
        className={`admin-scrollbar z-50 shrink-0 flex-col border-b border-[#0b5b60] bg-[#03444a] px-4 py-4 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-5 lg:py-7 ${
          isMobileNavOpen
            ? "fixed inset-y-0 left-0 flex w-[min(18rem,calc(100vw-2rem))] overflow-y-auto"
            : "hidden"
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-white/20 bg-[#00787c] text-sm font-bold text-white shadow-sm">
              99
            </span>
            <div className="min-w-0">
              <strong className="block text-sm font-extrabold tracking-tight text-white">
                Jagir Admin
              </strong>
              <span className="text-[11px] font-medium text-[#b9dcde]">Store management</span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-xl text-white hover:bg-white/10 lg:hidden"
            onClick={() => setIsMobileNavOpen(false)}
          >
            ×
          </button>
        </div>
        <p className="mb-2 mt-8 hidden px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9ad3da] lg:block">
          Workspace
        </p>
        <nav className="mt-5 flex flex-col gap-2 lg:mt-0">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsMobileNavOpen(false);
              }}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                activeTab === item.id
                  ? "border border-white/20 bg-white/15 text-white shadow-sm"
                  : "border border-transparent text-[#c8e5e6] hover:border-white/10 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="grid size-6 place-items-center text-base">{item.icon}</span>
              {item.label}
              {item.id === "orders" &&
                data.orders.filter((order) => order.status === "new").length > 0 && (
                  <span className="ml-auto rounded-full bg-[#e66a14] px-2 py-0.5 text-[10px] font-bold text-white">
                    {data.orders.filter((order) => order.status === "new").length}
                  </span>
                )}
            </button>
          ))}
        </nav>
      </aside>

      {isNotificationsOpen && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-slate-950/10 backdrop-blur-[1px]"
        />
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#dde2e5] pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              aria-controls="admin-sidebar"
              aria-expanded={isMobileNavOpen}
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 lg:hidden"
              onClick={() => setIsMobileNavOpen(true)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#9b7e48]">
                99 Jagir / Admin
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {navigation.find((item) => item.id === activeTab)?.label}
              </h1>
            </div>
          </div>
          <div
            className={`relative ml-auto flex items-center gap-2 ${
              isMobileNavOpen ? "z-30" : "z-50"
            }`}
          >
            <div ref={notificationAnchorRef}>
              <button
                type="button"
                onClick={() => {
                  setIsNotificationsOpen((open) => !open);
                  setNotificationActionError("");
                }}
                aria-label={`Notifications, ${unreadNotificationCount} unread`}
                aria-expanded={isNotificationsOpen}
                className="relative grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              >
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M10 21h4" />
                </svg>
                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-rose-600 px-1 text-[9px] font-bold leading-4 text-white">
                    {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                  </span>
                )}
              </button>
              {isNotificationsOpen && (
                <section
                  ref={notificationPanelRef}
                  aria-label="Notifications"
                  className="absolute right-0 top-full z-[60] mt-2 flex max-h-[calc(100dvh-5rem)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#b9dcde] bg-white shadow-[0_18px_48px_rgba(3,68,74,0.24)] ring-1 ring-[#03444a]/10"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
                      <p className="text-[10px] font-medium text-slate-500">
                        {unreadNotificationCount} unread
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsNotificationsOpen(false)}
                      aria-label="Close notifications"
                      className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                      ×
                    </button>
                  </div>
                  {notificationActionError && (
                    <p
                      role="alert"
                      className="mx-3 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"
                    >
                      {notificationActionError}
                    </p>
                  )}
                  {notifications.length ? (
                    <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.map((notification) => {
                        const customer = data.customers.find(
                          (item) => item.id === notification.customerId,
                        );
                        const order = notification.orderDocId
                          ? data.orders.find((item) => item.id === notification.orderDocId)
                          : undefined;
                        const isRead = notification.readBy.includes(user.uid);
                        const title =
                          notification.type === "customer_signup"
                            ? "New customer signed up"
                            : "New order received";
                        const details =
                          notification.type === "customer_signup"
                            ? customer
                              ? `${capitalizeWords(customer.name)} · ${customer.email}`
                              : "Customer profile"
                            : order
                              ? `${order.orderId} · ${capitalizeWords(order.name)}`
                              : "Order details";

                        return (
                          <button
                            type="button"
                            key={notification.id}
                            onClick={() => void openNotification(notification)}
                            className={`block w-full px-4 py-3 text-left transition hover:bg-indigo-50 ${
                              isRead ? "bg-white" : "bg-indigo-50/60"
                            }`}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <strong className="text-xs font-bold text-slate-800">{title}</strong>
                              {!isRead && (
                                <span className="size-2 shrink-0 rounded-full bg-indigo-600" />
                              )}
                            </span>
                            <span className="mt-1 block truncate text-[11px] text-slate-600">
                              {details}
                            </span>
                            <span className="mt-1 block text-[10px] text-slate-400">
                              {formatNotificationTime(notification.createdAt)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="px-4 py-8 text-center text-xs text-slate-500">
                      No customer activity yet.
                    </p>
                  )}
                </section>
              )}
            </div>
            <span className="hidden text-right sm:block">
              <strong className="block text-xs text-slate-700">{user.email}</strong>
              <small className="text-[10px] font-semibold text-emerald-600">
                Admin access verified
              </small>
            </span>
            <button
              type="button"
              onClick={() => firebaseAuth && void signOut(firebaseAuth)}
              disabled={isNotificationsOpen}
              aria-label="Sign out"
              title="Sign out"
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-2 text-[10px] font-bold transition ${
                isNotificationsOpen
                  ? "cursor-not-allowed bg-slate-100 text-slate-400 opacity-60"
                  : "bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 17l5-5-5-5" />
                <path d="M15 12H3" />
                <path d="M15 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4" />
              </svg>
              <span>Sign out</span>
            </button>
          </div>
        </header>

        {data.error && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            Firebase data error: {data.error}
          </p>
        )}
        {data.loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm font-medium text-slate-500">
            Loading live store data…
          </div>
        ) : (
          renderActiveView()
        )}
      </main>
    </div>
  );
}
