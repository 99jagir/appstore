import { useEffect, useRef, useState } from "react";
import { Timestamp } from "firebase/firestore";
import { Icon } from "../../../components/ui/Icon";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import { OrderInvoice } from "../../../components/OrderInvoice";
import { capitalizeWords } from "../../../lib/textFormatting";
import {
  getEmailDomainSuggestion,
  isValidEmailAddress,
} from "../../../lib/emailValidation";
import { useStorefrontContext } from "../context/StorefrontContext";
import { MAX_SAVED_CUSTOMER_ADDRESSES } from "../lib/customerAddresses";
import { BrowseCollectionPage } from "../pages/BrowseCollectionPage";
import { CheckoutPage } from "../pages/CheckoutPage";
import { HomePage } from "../pages/HomePage";
import { ProductDetailsPage } from "../pages/ProductDetailsPage";

function formatOrderDate(value: unknown) {
  if (!(value instanceof Timestamp)) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value.toDate());
}

function formatOrderStatus(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getTrackingStatus(status: string, deliveryStatus: string) {
  if (status === "cancelled") return "cancelled";
  if (
    status === "complete" ||
    status === "delivered" ||
    deliveryStatus === "delivered"
  ) {
    return "delivered";
  }
  if (status === "shipped" || deliveryStatus === "out_for_delivery")
    return "shipped";
  if (status === "processing" || deliveryStatus === "packed")
    return "processing";
  return "new";
}

export function StorefrontLayout() {
  const [isSignOutConfirmationOpen, setIsSignOutConfirmationOpen] =
    useState(false);
  const [isExitConfirmationOpen, setIsExitConfirmationOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const exitConfirmationOpenRef = useRef(false);
  const exitApprovedRef = useRef(false);
  const [isWhatsAppOrderReviewOpen, setIsWhatsAppOrderReviewOpen] =
    useState(false);
  const [isCustomerNotificationsOpen, setIsCustomerNotificationsOpen] =
    useState(false);
  const customerNotificationsAnchorRef = useRef<HTMLDivElement>(null);
  const [accountMode, setAccountMode] = useState<"signup" | "signin">("signin");
  const [accountTab, setAccountTab] = useState<"details" | "orders">("details");
  const [isEditingAccount, setIsEditingAccount] = useState(false);
  const [isSavingAccountDetails, setIsSavingAccountDetails] = useState(false);
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(
    null,
  );
  const {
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
    customerId,
    customerOrders,
    isLoadingCustomerOrders,
    customerOrdersError,
    customerNotifications,
    customerNotificationsError,
    savedCustomerAddressOptions,
    isLoadingCustomerAddresses,
    customerAddressError,
    setCustomerAddressError,
    accountForm,
    setAccountForm,
    saveCustomerProfile,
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
    isGoogleLinkingPending,
    verifiedEmail,
    isSendingOtp,
    isVerifyingOtp,
    customerError,
    setCustomerError,
    markCustomerNotificationRead,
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
    handleCustomerSignOut,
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
  } = useStorefrontContext();
  const accountProfileSnapshotRef = useRef(accountForm);

  useEffect(() => {
    if (activePanel === "account") setAccountTab("details");
  }, [activePanel]);

  const whatsappOrderDigits =
    typeof storefrontContent.whatsappOrderNumber === "string"
      ? storefrontContent.whatsappOrderNumber.replace(/\D/g, "")
      : "";
  const whatsappOrderRecipient = /^\d{8,15}$/.test(whatsappOrderDigits)
    ? whatsappOrderDigits
    : "";
  const whatsappBundleLines = Object.entries(bundleQuantities).flatMap(
    ([bundleKey, quantity]) => {
      const bundleIndex = bundleOffers.findIndex(
        (bundle, index) => (bundle.id ?? `bundle-${index}`) === bundleKey,
      );
      const bundle = bundleOffers[bundleIndex];
      if (!bundle || quantity <= 0) return [];
      const includedProducts = bundle.productIds
        .map((id) => products.find((product) => product.id === id))
        .filter((product) => product !== undefined);
      const bundlePrice = bundle.price ?? storefrontContent.bundlePrice;
      return [
        `• ${bundle.title} bundle × ${quantity} — ₹${bundlePrice * quantity}`,
        ...includedProducts.map(
          (product) => `  - ${product.name} × ${quantity}`,
        ),
      ];
    },
  );
  const whatsappSingleItemLines = products
    .filter((product) => cart[product.id])
    .map((product) => {
      const quantity = cart[product.id];
      return `• ${product.name} × ${quantity} — ₹${product.price * quantity}`;
    });
  const loggedInCustomerName = accountCreated
    ? capitalizeWords(accountForm.name)
    : "";
  const emailDomainSuggestion = getEmailDomainSuggestion(accountForm.email);
  const accountServiceAreaPin = serviceAreas.find(
    (area) => area.name === accountForm.locality,
  )?.pin;
  const whatsappDeliveryAddress = [
    capitalizeWords(accountForm.houseNo),
    capitalizeWords(accountForm.street),
    accountForm.landmark
      ? `Landmark: ${capitalizeWords(accountForm.landmark)}`
      : "",
    capitalizeWords(accountForm.locality),
  ]
    .filter(Boolean)
    .join(", ");
  const whatsappOrderMessage = [
    loggedInCustomerName
      ? `Hello, I am ${loggedInCustomerName}, and I would like to request these products:`
      : "Hello, I would like to request these products:",
    `Mobile: +91 ${accountForm.phone}`,
    `Delivery address: ${whatsappDeliveryAddress}`,
    "",
    "Order details:",
    ...whatsappBundleLines,
    ...whatsappSingleItemLines,
    `Items subtotal: ₹${cartSubtotal}`,
    ...(bundleSavings > 0 ? [`Bundle savings: -₹${bundleSavings}`] : []),
    `Items total: ₹${cartTotal}`,
    `Delivery: ${deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}`,
    `Order total: ₹${grandTotal}`,
  ].join("\n");
  const whatsappOrderHref = whatsappOrderRecipient
    ? `https://wa.me/${whatsappOrderRecipient}?text=${encodeURIComponent(whatsappOrderMessage)}`
    : "";
  const isCustomerSignedIn = accountCreated && Boolean(customerId);
  const supportMessage = `Hello, I am ${loggedInCustomerName || "a customer"}. I need help with my account or order.`;
  const supportHref = whatsappOrderRecipient
    ? `https://wa.me/${whatsappOrderRecipient}?text=${encodeURIComponent(supportMessage)}`
    : "";
  const unreadCustomerNotificationCount = customerNotifications.filter(
    (notification) => !notification.read,
  ).length;
  const isStoreHome = activePage.type === "home";

  useEffect(() => {
    if (!isStoreHome) return;

    const pushExitGuard = () => {
      if (window.history.state?.storefrontExitGuard) return;
      window.history.pushState({ storefrontExitGuard: true }, "", window.location.href);
    };
    const handlePopState = () => {
      if (exitApprovedRef.current) return;
      pushExitGuard();
      if (!exitConfirmationOpenRef.current) {
        exitConfirmationOpenRef.current = true;
        setIsExitConfirmationOpen(true);
      }
    };

    pushExitGuard();
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isStoreHome]);

  const cancelExit = () => {
    exitConfirmationOpenRef.current = false;
    setIsExitConfirmationOpen(false);
  };

  const confirmExit = () => {
    exitApprovedRef.current = true;
    setIsExitConfirmationOpen(false);
    window.history.back();
  };

  const confirmSignOut = async () => {
    setIsSigningOut(true);
    const signedOut = await handleCustomerSignOut();
    setIsSigningOut(false);
    if (signedOut) {
      window.location.reload();
      return;
    }
    setIsSignOutConfirmationOpen(false);
  };
  const isEditingCustomer = accountCreated && isEditingAccount;
  const returnToAccountProfile = () => {
    setAccountForm(accountProfileSnapshotRef.current);
    setCustomerError("");
    setIsEditingAccount(false);
  };
  const closeActivePanel = () => {
    if (activePanel === "account" && isEditingAccount) returnToAccountProfile();
    setActivePanel(null);
  };

  useEffect(() => {
    if (!isCustomerNotificationsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !customerNotificationsAnchorRef.current?.contains(event.target)
      ) {
        setIsCustomerNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsCustomerNotificationsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCustomerNotificationsOpen]);

  return (
    <div className="min-h-screen bg-[#f3fafa] text-[#163f43]">
      <div className="announcement">{storefrontContent.announcement}</div>

      <header className="sticky top-0 z-30 border-b border-[#cbe5e6] bg-[#f8fcfb]/95 backdrop-blur-xl">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={openLocationPopup}
            className="flex min-w-0 items-center gap-2 rounded-full pr-2 text-left transition hover:opacity-85"
            aria-label="Change delivery location"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#ccebed] text-[#03444a]">
              <Icon name="pin" size={17} />
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#5f7f81]">
                Delivering to · {selectedLocation.pin}
              </span>
              <span className="flex items-center gap-1 text-sm font-bold">
                <span className="truncate">
                  Home · {capitalizeWords(selectedLocation.name)}
                </span>
                <span className="shrink-0 rotate-90 text-[#00a8a8]">
                  <Icon name="chevron" size={14} strokeWidth={2.2} />
                </span>
              </span>
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-2">
            {accountCreated && customerId && (
              <div ref={customerNotificationsAnchorRef}>
                <button
                  type="button"
                  onClick={() =>
                    setIsCustomerNotificationsOpen((open) => !open)
                  }
                  aria-label={`Notifications${unreadCustomerNotificationCount ? `, ${unreadCustomerNotificationCount} unread` : ""}`}
                  aria-expanded={isCustomerNotificationsOpen}
                  className="relative grid size-9 place-items-center rounded-full border border-[#cbe5e6] bg-white text-[#03444a] transition hover:bg-[#eff9f9]"
                >
                  <svg
                    width="18"
                    height="18"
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
                  {unreadCustomerNotificationCount > 0 && (
                    <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-[#e66a14] px-1 text-[9px] font-extrabold text-white">
                      {unreadCustomerNotificationCount > 9
                        ? "9+"
                        : unreadCustomerNotificationCount}
                    </span>
                  )}
                </button>
                {isCustomerNotificationsOpen && (
                  <section
                    aria-label="Customer notifications"
                    className="absolute left-1/2 top-full z-[60] mt-2 w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border border-[#cbe5e6] bg-white shadow-[0_12px_36px_rgba(3,68,74,0.18)] sm:left-auto sm:right-0 sm:translate-x-0"
                  >
                    <div className="flex items-center justify-between border-b border-[#e5f1f1] px-4 py-3">
                      <div>
                        <h2 className="text-sm font-extrabold text-[#03444a]">
                          Notifications
                        </h2>
                        <p className="mt-0.5 text-[10px] text-[#668789]">
                          {unreadCustomerNotificationCount} unread
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCustomerNotificationsOpen(false)}
                        className="grid size-8 place-items-center rounded-full text-[#52777a] hover:bg-[#eff9f9]"
                        aria-label="Close notifications"
                      >
                        <Icon name="close" size={15} />
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto p-3">
                      {customerNotificationsError ? (
                        <p
                          role="alert"
                          className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700"
                        >
                          Notifications could not be loaded:{" "}
                          {customerNotificationsError}
                        </p>
                      ) : customerNotifications.length ? (
                        <div className="space-y-2">
                          {customerNotifications.map((notification) => (
                            <button
                              key={notification.id}
                              type="button"
                              onClick={() => {
                                if (!notification.read) {
                                  void markCustomerNotificationRead(
                                    notification.id,
                                  );
                                }
                              }}
                              className={`w-full rounded-xl border p-3 text-left transition ${
                                notification.read
                                  ? "border-[#e5f1f1] bg-white"
                                  : "border-[#b9dcde] bg-[#eff9f9]"
                              }`}
                            >
                              <span className="flex items-center justify-between gap-2">
                                <strong className="text-xs text-[#03444a]">
                                  Order update
                                </strong>
                                {!notification.read && (
                                  <span
                                    className="size-2 rounded-full bg-[#e66a14]"
                                    aria-label="Unread"
                                  />
                                )}
                              </span>
                              <span className="mt-1 block text-[11px] leading-relaxed text-[#52777a]">
                                {notification.message}
                              </span>
                              <span className="mt-1.5 block text-[10px] text-[#819a9b]">
                                {formatOrderDate(notification.createdAt)}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="px-2 py-6 text-center text-xs text-[#668789]">
                          You’re all caught up. New order updates will appear
                          here.
                        </p>
                      )}
                    </div>
                  </section>
                )}
              </div>
            )}
            <button
              className="header-logo"
              onClick={() => goHome()}
              aria-label="99 jagir home"
            >
              <img
                src="/99-jagir-logo.png"
                alt="99 Jagir"
                className="header-logo-image"
                draggable={false}
              />
            </button>
          </div>
        </div>
      </header>

      {isSignOutConfirmationOpen && (
        <div className="fixed inset-x-4 top-20 z-[60] mx-auto max-w-sm rounded-2xl border border-[#cbe5e6] bg-white p-4 shadow-[0_12px_36px_rgba(3,68,74,0.2)]">
          <div
            role="alertdialog"
            aria-labelledby="sign-out-confirmation-title"
            aria-describedby="sign-out-confirmation-description"
          >
            <h2
              id="sign-out-confirmation-title"
              className="text-sm font-extrabold text-[#03444a]"
            >
              Sign out?
            </h2>
            <p
              id="sign-out-confirmation-description"
              className="mt-1 text-xs text-[#5f7f81]"
            >
              Are you sure you want to sign out?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsSignOutConfirmationOpen(false)}
                disabled={isSigningOut}
                className="rounded-full border border-[#cbe5e6] px-4 py-2 text-xs font-bold text-[#03444a] transition hover:bg-[#eff9f9] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmSignOut()}
                disabled={isSigningOut}
                className="rounded-full bg-[#03444a] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#00666a] disabled:opacity-60"
              >
                {isSigningOut ? "Signing out…" : "OK"}
              </button>
            </div>
          </div>
        </div>
      )}

      {isExitConfirmationOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#03444a]/45 p-4 backdrop-blur-[2px]"
          onMouseDown={cancelExit}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="exit-confirmation-title"
            aria-describedby="exit-confirmation-description"
            className="w-full max-w-sm rounded-2xl border border-[#cbe5e6] bg-white p-5 shadow-[0_16px_48px_rgba(3,68,74,0.25)]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2
              id="exit-confirmation-title"
              className="text-base font-extrabold text-[#03444a]"
            >
              Leave 99 Jagir?
            </h2>
            <p
              id="exit-confirmation-description"
              className="mt-2 text-sm leading-relaxed text-[#5f7f81]"
            >
              Are you sure you want to leave the store? You’ll stay signed in.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={cancelExit}
                className="rounded-full border border-[#cbe5e6] px-4 py-2 text-xs font-bold text-[#03444a] transition hover:bg-[#eff9f9]"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={confirmExit}
                className="rounded-full bg-[#03444a] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#00666a]"
              >
                Leave store
              </button>
            </div>
          </section>
        </div>
      )}

      <main className="mx-auto max-w-6xl pb-28">
        {catalogError && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-xl border border-[#f1b58d] bg-[#fff3ea] px-4 py-3 text-xs font-semibold text-[#8d3f0b] sm:mx-6"
          >
            Store data could not be refreshed: {catalogError}
          </div>
        )}
        {activePage.type === "home" ? (
          <HomePage />
        ) : activePage.type === "product" && selectedProduct ? (
          <ProductDetailsPage />
        ) : activePage.type === "checkout" ? (
          <CheckoutPage />
        ) : (
          <BrowseCollectionPage />
        )}
        {activePage.type !== "checkout" && (
          <section className="mx-4 mt-10 rounded-[28px] bg-[#03444a] px-6 py-8 text-center text-white sm:mx-6 sm:px-10">
            <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-white/10 text-[#9ad3da]">
              <Icon name="whatsapp" size={24} />
            </span>
            <h2 className="font-display mt-3 text-3xl">
              {storefrontContent.whatsappTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#c7ebed]">
              {storefrontContent.whatsappDescription}
            </p>
            {whatsappJoined ? (
              <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-[#9ad3da]/40 bg-white/10 px-5 py-2.5 text-xs font-bold text-[#e8f8f8]">
                <Icon name="sparkle" size={14} /> Subscribed on WhatsApp (+91{" "}
                {whatsappNumber})
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  setWhatsappJoined(true);
                }}
                className="mx-auto mt-5 flex max-w-sm items-center rounded-full bg-white p-1.5"
              >
                <span className="border-r border-[#d7e9ea] pl-3 pr-2 text-xs font-bold text-[#03444a]">
                  +91
                </span>
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={whatsappNumber}
                  onChange={(event) =>
                    setWhatsappNumber(event.target.value.replace(/\D/g, ""))
                  }
                  placeholder="WhatsApp phone number"
                  className="min-w-0 flex-1 bg-transparent px-2.5 text-xs text-[#163f43] outline-none placeholder:text-[#6c898b]"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full bg-[#e66a14] px-4 py-2 text-xs font-bold text-white"
                >
                  Join us
                </button>
              </form>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        <button
          className={
            activePanel === null && activePage.type === "home" ? "active" : ""
          }
          onClick={() => goHome()}
        >
          <Icon name="home" size={22} />
          <span>Home</span>
        </button>
        <button
          className={activePanel === "menu" ? "active" : ""}
          onClick={() => setActivePanel("menu")}
        >
          <Icon name="grid" size={22} />
          <span>Menu</span>
        </button>
        <button
          className={`cart-nav ${activePanel === "cart" ? "active" : ""}`}
          onClick={() => setActivePanel("cart")}
        >
          <span className="cart-icon">
            <Icon name="cart" size={22} />
            {cartCount > 0 && <b>{cartCount}</b>}
          </span>
          <span>Cart</span>
        </button>
        <button
          className={activePanel === "account" ? "active" : ""}
          onClick={() => setActivePanel("account")}
        >
          <Icon name="user" size={22} />
          <span>Account</span>
        </button>
      </nav>

      {activePanel && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#03444a]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          onMouseDown={closeActivePanel}
        >
          <div
            className="panel-sheet"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#9ad3da] sm:hidden" />
            <div className="mb-6 grid grid-cols-1 gap-y-2 lg:flex lg:items-center lg:justify-between">
              <div className="col-start-1 row-start-2 flex min-w-0 flex-col gap-0 lg:row-start-auto">
                <span className="eyebrow whitespace-nowrap">
                  {activePanel === "menu"
                    ? "Explore the store"
                    : activePanel === "cart"
                      ? "Your basket"
                      : "Welcome to 99 jagir"}
                </span>
                <div className="flex min-w-0 items-center gap-3">
                  {activePanel === "account" && isEditingCustomer && (
                    <button
                      type="button"
                      onClick={returnToAccountProfile}
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-[#9ad3da] bg-white text-[#03444a] transition hover:bg-[#eff9f9]"
                      aria-label="Back to profile"
                      title="Back to profile"
                    >
                      <Icon name="back" size={16} />
                    </button>
                  )}
                  <h2 className="font-display whitespace-nowrap text-xl lg:text-3xl">
                    {activePanel === "menu"
                      ? "All categories"
                      : activePanel === "cart"
                        ? cartCount === 0
                          ? "Cart items"
                          : `Cart · ${cartCount} ${cartCount === 1 ? "item" : "items"}`
                        : "Your account"}
                  </h2>
                </div>
              </div>
              <div className="col-start-1 row-start-1 flex shrink-0 items-center justify-end gap-2 lg:row-start-auto">
                {activePanel === "account" && accountCreated && customerId && (
                  <button
                    type="button"
                    onClick={() => setIsSignOutConfirmationOpen(true)}
                    aria-label="Sign out"
                    title="Sign out"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#9ad3da] bg-white px-2.5 text-[10px] font-bold text-[#03444a] transition hover:border-[#00a8a8] hover:bg-[#eff9f9]"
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
                )}
                <button
                  className="grid size-9 place-items-center rounded-full bg-[#dff2f3]"
                  onClick={closeActivePanel}
                  aria-label="Close"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
            </div>

            {activePanel === "menu" && (
              <div className="grid grid-cols-2 gap-3">
                {categories.map((category) => {
                  const isSelected = activeCategoryName === category.name;
                  return (
                    <button
                      key={category.name}
                      onClick={() => openCategoryPage(category.name)}
                      aria-pressed={isSelected}
                      className={`flex items-center gap-3 rounded-2xl p-3 text-left text-sm font-bold transition ${
                        isSelected
                          ? "border-2 border-[#e66a14] bg-[#fff6ef] text-[#03444a] shadow-[0_0_0_3px_rgba(230,106,20,0.15)]"
                          : "border border-[#cbe5e6] bg-white"
                      }`}
                    >
                      <span
                        className={`grid size-11 shrink-0 place-items-center rounded-xl tone-${category.tone}`}
                      >
                        <CategoryIcon icon={category.icon} size={26} />
                      </span>
                      <span>{category.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activePanel === "cart" &&
              (cartCount === 0 ? (
                <div className="py-8 text-center">
                  <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#d9f1f3] text-[#03444a]">
                    <Icon name="bag" size={28} />
                  </span>
                  <h3 className="font-display mt-4 text-2xl">
                    Your basket is waiting
                  </h3>
                  <p className="mt-2 text-sm text-[#648486]">
                    Add a few lovely finds from our ₹199, ₹99, ₹79 and ₹49
                    stores.
                  </p>
                  <button
                    onClick={() => setActivePanel(null)}
                    className="mt-6 rounded-full bg-[#03444a] px-6 py-3 text-sm font-bold text-white"
                  >
                    Start shopping
                  </button>
                </div>
              ) : (
                <div>
                  <div className="max-h-[45vh] space-y-3 overflow-auto pr-1">
                    {Object.entries(bundleQuantities).map(
                      ([bundleKey, quantity]) => {
                        const bundleIndex = bundleOffers.findIndex(
                          (item, index) =>
                            (item.id ?? `bundle-${index}`) === bundleKey,
                        );
                        const bundle = bundleOffers[bundleIndex];
                        if (!bundle) return null;
                        const bundlePrice =
                          bundle.price ?? storefrontContent.bundlePrice;
                        const originalPrice =
                          bundle.originalPrice ??
                          storefrontContent.bundleOriginalPrice;
                        const bundleProducts = bundle.productIds
                          .map((id) =>
                            products.find((product) => product.id === id),
                          )
                          .filter((product) => product !== undefined);
                        return (
                          <article
                            className="bundle-cart-row"
                            key={`cart-bundle-${bundleKey}`}
                          >
                            <div className="bundle-cart-heading">
                              <span className="bundle-cart-icon">
                                <Icon name="gift" size={20} />
                              </span>
                              <div>
                                <span>₹{bundlePrice} curated bundle</span>
                                <h3>{bundle.title}</h3>
                              </div>
                              <div className="quantity-control">
                                <button
                                  onClick={() => updateBundle(bundleKey, -1)}
                                  aria-label={`Remove one ${bundle.title} bundle`}
                                >
                                  <Icon name="minus" size={12} />
                                </button>
                                <span>{quantity}</span>
                                <button
                                  onClick={() => updateBundle(bundleKey, 1)}
                                  aria-label={`Add one ${bundle.title} bundle`}
                                >
                                  <Icon name="plus" size={12} />
                                </button>
                              </div>
                            </div>
                            <div className="bundle-cart-products">
                              {bundleProducts.map((product) => (
                                <div key={product.id}>
                                  <span className={`tone-${product.tone}`}>
                                    <Icon name={product.icon} size={14} />
                                  </span>
                                  <p>{product.name}</p>
                                  {quantity > 1 && <b>×{quantity}</b>}
                                </div>
                              ))}
                            </div>
                            <div className="bundle-cart-footer">
                              <button onClick={() => clearBundle(bundleKey)}>
                                <Icon name="close" size={12} /> Clear bundle
                              </button>
                              <div>
                                <s>₹{originalPrice * quantity}</s>
                                <strong>₹{bundlePrice * quantity}</strong>
                              </div>
                            </div>
                          </article>
                        );
                      },
                    )}

                    {products
                      .filter((product) => cart[product.id])
                      .map((product) => (
                        <div
                          key={`single-${product.id}`}
                          className="flex items-center gap-3 rounded-2xl border border-[#cbe5e6] bg-white p-3"
                        >
                          <span
                            className={`grid size-14 shrink-0 place-items-center rounded-xl tone-${product.tone}`}
                          >
                            <Icon name={product.icon} size={24} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="text-[8px] font-extrabold uppercase tracking-[0.12em] text-[#00a8a8]">
                              Single item
                            </span>
                            <h3 className="truncate text-sm font-bold">
                              {product.name}
                            </h3>
                            <p className="text-xs text-[#648486]">
                              ₹{product.price} each
                            </p>
                          </div>
                          <div className="quantity-control">
                            <button onClick={() => updateCart(product.id, -1)}>
                              <Icon name="minus" size={12} />
                            </button>
                            <span>{cart[product.id]}</span>
                            <button onClick={() => updateCart(product.id, 1)}>
                              <Icon name="plus" size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                  <div className="mt-5 border-t border-[#cbe5e6] pt-4">
                    {bundleSavings > 0 && (
                      <div className="mb-3 flex items-center justify-between rounded-xl bg-[#e3f5f5] px-3 py-2 text-xs font-bold text-[#00787c]">
                        <span>
                          <span className="mr-1 inline-block text-[#e66a14]">
                            ●
                          </span>{" "}
                          Launch bundle applied
                          {selectedBundleCount > 1
                            ? ` × ${selectedBundleCount}`
                            : ""}
                        </span>
                        <span>−₹{bundleSavings}</span>
                      </div>
                    )}
                    {whatsappOrderHref && !isCustomerSignedIn && (
                      <p className="mb-3 text-right text-[11px] text-[#668789]">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMode("signin");
                            setIsEditingAccount(false);
                            setActivePanel("account");
                          }}
                          className="font-extrabold text-[#00787c] underline underline-offset-2"
                        >
                          Sign in
                        </button>{" "}
                        to order through WhatsApp.
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-[#648486]">
                          Estimated total
                        </p>
                        <strong className="text-xl">₹{cartTotal}</strong>
                        {bundleSavings > 0 && (
                          <span className="ml-2 text-xs text-[#789496] line-through">
                            ₹{cartSubtotal}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {whatsappOrderHref && isCustomerSignedIn ? (
                          <button
                            type="button"
                            onClick={() => setIsWhatsAppOrderReviewOpen(true)}
                            aria-label="Review order before sending on WhatsApp"
                            title="Review order before sending on WhatsApp"
                            className="grid size-12 place-items-center rounded-full bg-[#25d366] text-white transition hover:bg-[#1fb95a]"
                          >
                            <Icon name="whatsapp" size={23} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            aria-label={
                              whatsappOrderHref
                                ? "Sign in to order through WhatsApp"
                                : "WhatsApp order requests are not configured"
                            }
                            title={
                              whatsappOrderHref
                                ? "Sign in to order through WhatsApp"
                                : "WhatsApp order requests are not configured"
                            }
                            className="grid size-12 cursor-not-allowed place-items-center rounded-full bg-[#25d366]/45 text-white"
                          >
                            <Icon name="whatsapp" size={23} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={openCheckoutPage}
                          className="rounded-full bg-[#03444a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#00666a]"
                        >
                          Checkout
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

            {activePanel === "account" &&
              (accountCreated && !isEditingAccount ? (
                <div className="account-success">
                  <div className="account-profile-header">
                    <div className="account-profile-avatar" aria-hidden="true">
                      {capitalizeWords(accountForm.name).charAt(0) || "C"}
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <span className="eyebrow">Account verified</span>
                      <h3>{capitalizeWords(accountForm.name)}</h3>
                      <p>{verifiedEmail || accountForm.email}</p>
                    </div>
                    <span className="account-verified-badge">
                      <Icon name="check" size={12} />
                      Verified
                    </span>
                  </div>
                  {customerError && (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-semibold text-rose-700"
                    >
                      {customerError}
                    </p>
                  )}
                  <div
                    className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-[#eaf5f5] p-1"
                    role="tablist"
                    aria-label="Account sections"
                  >
                    <button
                      type="button"
                      role="tab"
                      id="account-details-tab"
                      aria-selected={accountTab === "details"}
                      aria-controls="account-details-panel"
                      onClick={() => setAccountTab("details")}
                      className={`min-w-0 rounded-xl px-3 py-3 text-left transition ${
                        accountTab === "details"
                          ? "bg-white text-[#03444a] shadow-sm"
                          : "text-[#668789] hover:text-[#03444a]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-xs font-extrabold">
                        <Icon name="user" size={15} />
                        Account info
                      </span>
                      <span className="mt-1 block truncate text-[9px]">
                        Personal and delivery details
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="account-orders-tab"
                      aria-selected={accountTab === "orders"}
                      aria-controls="account-orders-panel"
                      onClick={() => setAccountTab("orders")}
                      className={`min-w-0 rounded-xl px-3 py-3 text-left transition ${
                        accountTab === "orders"
                          ? "bg-white text-[#03444a] shadow-sm"
                          : "text-[#668789] hover:text-[#03444a]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-xs font-extrabold">
                        <Icon name="bag" size={15} />
                        Order history
                      </span>
                      <span className="mt-1 block truncate text-[9px]">
                        {customerOrders.length}{" "}
                        {customerOrders.length === 1 ? "order" : "orders"} and
                        tracking
                      </span>
                    </button>
                  </div>
                  <div
                    id="account-details-panel"
                    role="tabpanel"
                    aria-labelledby="account-details-tab"
                    hidden={accountTab !== "details"}
                    className="mt-4"
                  >
                    <section className="rounded-2xl border border-[#d6e9e9] bg-white p-4">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                          <span className="eyebrow">Profile</span>
                          <h4 className="mt-1 font-display text-base font-extrabold text-[#03444a]">
                            Account information
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            accountProfileSnapshotRef.current = accountForm;
                            setIsEditingAccount(true);
                          }}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#b9dcde] bg-[#f8fcfb] px-3 py-2 text-[10px] font-bold text-[#03444a] transition hover:border-[#00a8a8] hover:text-[#00787c]"
                        >
                          <Icon name="edit" size={12} />
                          Edit details
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl bg-[#f8fcfb] px-3 py-2.5">
                          <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#789496]">
                            Full name
                          </span>
                          <p className="mt-1 break-words text-xs font-bold text-[#234d50]">
                            {capitalizeWords(accountForm.name) || "Not added"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#f8fcfb] px-3 py-2.5">
                          <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#789496]">
                            Email address
                          </span>
                          <p className="mt-1 break-all text-xs font-bold text-[#234d50]">
                            {verifiedEmail || accountForm.email || "Not added"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#f8fcfb] px-3 py-2.5">
                          <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#789496]">
                            Mobile number
                          </span>
                          <p className="mt-1 text-xs font-bold text-[#234d50]">
                            {accountForm.phone
                              ? `+91 ${accountForm.phone}`
                              : "Not added"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 rounded-xl border border-[#e5f1f1] bg-[#f8fcfb] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#789496]">
                            Delivery address
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#dff2f3] px-2 py-1 text-[9px] font-bold text-[#03444a]">
                            <Icon name="pin" size={11} />
                            {capitalizeWords(accountForm.locality) ||
                              "Location not added"}
                            {accountServiceAreaPin &&
                              ` · PIN ${accountServiceAreaPin}`}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold leading-relaxed text-[#234d50]">
                          {[
                            capitalizeWords(accountForm.houseNo),
                            capitalizeWords(accountForm.street),
                          ]
                            .filter(Boolean)
                            .join(", ") || "Address not added"}
                        </p>
                        {accountForm.landmark && (
                          <p className="mt-1 text-[10px] text-[#668789]">
                            Landmark: {capitalizeWords(accountForm.landmark)}
                          </p>
                        )}
                      </div>
                    </section>
                    <p className="mt-3 text-center text-[10px] text-[#789496]">
                      Your customer profile is saved securely with your store
                      account.
                    </p>
                  </div>
                  <section
                    id="account-orders-panel"
                    role="tabpanel"
                    aria-labelledby="account-orders-tab"
                    hidden={accountTab !== "orders"}
                    className="order-history-section"
                  >
                    <div className="order-history-header">
                      <div>
                        <span className="eyebrow">Purchases</span>
                        <h4>Order history</h4>
                      </div>
                      {customerOrders.length > 0 && (
                        <span className="order-history-count">
                          {customerOrders.length}{" "}
                          {customerOrders.length === 1 ? "order" : "orders"}
                        </span>
                      )}
                    </div>
                    {isLoadingCustomerOrders && (
                      <p className="text-xs text-[#668789]">
                        Loading your orders…
                      </p>
                    )}
                    {customerOrdersError && (
                      <p
                        role="alert"
                        className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700"
                      >
                        {customerOrdersError}
                      </p>
                    )}
                    {!isLoadingCustomerOrders &&
                      !customerOrdersError &&
                      customerOrders.length === 0 && (
                        <div className="order-history-empty">
                          <span>
                            <Icon name="bag" size={18} />
                          </span>
                          <div>
                            <strong>No orders yet</strong>
                            <p>Your completed purchases will appear here.</p>
                          </div>
                        </div>
                      )}
                    {!customerOrdersError && customerOrders.length > 0 && (
                      <div className="order-history-list">
                        {customerOrders.map((order) => (
                          <article
                            key={order.id}
                            className="order-history-card"
                          >
                            <div className="order-history-card-top">
                              <span
                                className="order-history-bag"
                                aria-hidden="true"
                              >
                                <Icon name="bag" size={16} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <strong>{order.orderId}</strong>
                                <p>{formatOrderDate(order.createdAt)}</p>
                              </div>
                              <strong className="order-history-total">
                                ₹{order.total.toLocaleString("en-IN")}
                              </strong>
                            </div>
                            <p className="order-history-items">
                              {order.items
                                .map(
                                  (item) => `${item.quantity} × ${item.name}`,
                                )
                                .join(" · ")}
                            </p>
                            {getTrackingStatus(
                              order.status,
                              order.deliveryStatus,
                            ) === "cancelled" ? (
                              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                                <span className="mr-1.5" aria-hidden="true">
                                  ✕
                                </span>
                                Cancelled
                              </div>
                            ) : (
                              <div
                                className="mt-4 grid grid-cols-4"
                                aria-label={`Order tracking: ${formatOrderStatus(getTrackingStatus(order.status, order.deliveryStatus))}`}
                              >
                                {(
                                  [
                                    "new",
                                    "processing",
                                    "shipped",
                                    "delivered",
                                  ] as const
                                ).map((step, index) => {
                                  const currentStatus = getTrackingStatus(
                                    order.status,
                                    order.deliveryStatus,
                                  );
                                  const activeIndex = [
                                    "new",
                                    "processing",
                                    "shipped",
                                    "delivered",
                                  ].indexOf(currentStatus);
                                  const complete = index <= activeIndex;
                                  return (
                                    <div
                                      key={step}
                                      className="relative flex flex-col items-center"
                                    >
                                      {index > 0 && (
                                        <span
                                          className={`absolute right-1/2 top-[11px] h-0.5 w-full ${
                                            index <= activeIndex
                                              ? "bg-[#00a8a8]"
                                              : "bg-[#dceaea]"
                                          }`}
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span
                                        className={`relative z-10 grid size-6 place-items-center rounded-full border text-[10px] font-extrabold ${
                                          complete
                                            ? "border-[#008f91] bg-[#008f91] text-white"
                                            : "border-[#d2e3e4] bg-white text-[#91a8a9]"
                                        }`}
                                        aria-hidden="true"
                                      >
                                        {complete ? "✓" : index + 1}
                                      </span>
                                      <span
                                        className={`mt-1.5 text-center text-[9px] font-bold ${
                                          index === activeIndex
                                            ? "text-[#03444a]"
                                            : complete
                                              ? "text-[#398486]"
                                              : "text-[#91a8a9]"
                                        }`}
                                      >
                                        {formatOrderStatus(step)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                            <div className="mt-3 flex justify-end">
                              <button
                                type="button"
                                aria-expanded={expandedInvoiceId === order.id}
                                aria-controls={`customer-invoice-${order.id}`}
                                onClick={() =>
                                  setExpandedInvoiceId((current) =>
                                    current === order.id ? null : order.id,
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#b9dcde] px-3 py-1.5 text-[10px] font-bold text-[#03444a] transition hover:bg-[#eff9f9]"
                              >
                                {expandedInvoiceId === order.id
                                  ? "Hide invoice"
                                  : "View invoice"}
                                <span
                                  className={`transition-transform ${
                                    expandedInvoiceId === order.id
                                      ? "rotate-90"
                                      : ""
                                  }`}
                                >
                                  <Icon name="chevron" size={12} />
                                </span>
                              </button>
                            </div>
                            {expandedInvoiceId === order.id && (
                              <div className="mt-3">
                                <OrderInvoice
                                  details={{
                                    id: `customer-invoice-${order.id}`,
                                    orderId: order.orderId,
                                    createdAt: order.createdAt,
                                    name: order.name,
                                    email: order.email,
                                    phone: order.phone,
                                    address: order.address,
                                    paymentMethod: order.paymentMethod,
                                    paymentStatus: order.paymentStatus,
                                    status: order.status,
                                    items: order.items,
                                    savings: order.savings,
                                    total: order.total,
                                  }}
                                />
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                  <div className="mt-4 flex min-w-0 items-center gap-2 border-t border-[#e2eeee] pt-4">
                    <p className="min-w-0 flex-1 truncate text-[11px] text-[#668789]">
                      <strong className="mr-1 text-[#03444a]">
                        Need a hand?
                      </strong>
                      Contact support for account or order help.
                    </p>
                    {supportHref ? (
                      <a
                        href={supportHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Chat with support"
                        title="Chat with support"
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#9ad3da] bg-[#eff9f9] px-3 text-[10px] font-extrabold text-[#03444a] transition hover:bg-[#dff2f3]"
                      >
                        <Icon name="whatsapp" size={14} />
                        Chat
                      </a>
                    ) : (
                      <p className="shrink-0 whitespace-nowrap rounded-full bg-[#eff9f9] px-3 py-2 text-[10px] text-[#668789]">
                        Support unavailable
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {!isEditingCustomer && (
                    <div
                      className="mb-5 flex rounded-full bg-[#e5f3f4] p-1"
                      role="tablist"
                      aria-label="Account options"
                    >
                      {(["signin", "signup"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          role="tab"
                          id={`account-${mode}-tab`}
                          aria-selected={accountMode === mode}
                          aria-controls="account-form-panel"
                          onClick={() => setAccountMode(mode)}
                          className={`flex-1 rounded-full px-4 py-2.5 text-sm font-extrabold transition ${
                            accountMode === mode
                              ? "bg-white text-[#03444a] shadow-sm"
                              : "text-[#668789] hover:text-[#03444a]"
                          }`}
                        >
                          {mode === "signin" ? "Sign in" : "Sign up"}
                        </button>
                      ))}
                    </div>
                  )}
                  <form
                    id="account-form-panel"
                    {...(!isEditingCustomer
                      ? {
                          role: "tabpanel" as const,
                          "aria-labelledby": `account-${accountMode}-tab`,
                        }
                      : {})}
                    className="account-form"
                    onSubmit={async (event) => {
                      event.preventDefault();
                      if (isEditingCustomer) {
                        setIsSavingAccountDetails(true);
                        try {
                          if (await saveCustomerProfile())
                            setIsEditingAccount(false);
                        } finally {
                          setIsSavingAccountDetails(false);
                        }
                        return;
                      }
                      startOtpVerification(
                        accountMode === "signin" ? "signin" : "account",
                      );
                    }}
                  >
                    {customerError && (
                      <p
                        role="alert"
                        className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                      >
                        {customerError}
                      </p>
                    )}
                    <label>
                      <span>
                        Email ID <b className="text-[#e66a14]">*</b>
                      </span>
                      <input
                        required
                        type="email"
                        autoComplete="email"
                        aria-invalid={
                          accountForm.email.trim().length > 0 &&
                          (!isValidEmailAddress(accountForm.email) ||
                            Boolean(emailDomainSuggestion))
                        }
                        value={accountForm.email}
                        readOnly={isEditingCustomer}
                        onChange={(event) => {
                          if (!isEditingCustomer) {
                            setAccountForm({
                              ...accountForm,
                              email: event.target.value,
                            });
                          }
                        }}
                        placeholder="name@example.com"
                      />
                      {emailDomainSuggestion && !isEditingCustomer && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountForm((current) => ({
                              ...current,
                              email: emailDomainSuggestion,
                            }));
                            setCustomerError("");
                            setOtpError("");
                          }}
                          className="mt-2 flex w-full items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-left text-[11px] font-semibold text-amber-800"
                        >
                          <span>Did you mean {emailDomainSuggestion}?</span>
                          <span className="font-extrabold">Use this</span>
                        </button>
                      )}
                    </label>

                    {(accountMode === "signup" || isEditingCustomer) && (
                      <>
                        {!isEditingCustomer && (
                          <div className="account-test-note">
                            <Icon name="pin" size={18} />
                            <div>
                              <strong>Local delivery test</strong>
                              <span>
                                Currently serving selected areas within
                                approximately 10 km of Bandlaguda Jagir.
                              </span>
                            </div>
                          </div>
                        )}

                        <label>
                          <span>
                            Full name <b className="text-[#e66a14]">*</b>
                          </span>
                          <input
                            required
                            minLength={2}
                            autoComplete="name"
                            className="capitalize"
                            value={accountForm.name}
                            onChange={(event) =>
                              setAccountForm({
                                ...accountForm,
                                name: event.target.value,
                              })
                            }
                            placeholder="Enter your full name"
                          />
                        </label>

                        <label>
                          <span>
                            Mobile number <b className="text-[#e66a14]">*</b>
                          </span>
                          <div className="phone-input">
                            <b>+91</b>
                            <input
                              required
                              inputMode="numeric"
                              pattern="[0-9]{10}"
                              maxLength={10}
                              autoComplete="tel"
                              value={accountForm.phone}
                              onChange={(event) =>
                                setAccountForm({
                                  ...accountForm,
                                  phone: event.target.value.replace(/\D/g, ""),
                                })
                              }
                              placeholder="10-digit mobile number"
                            />
                          </div>
                        </label>

                        <label>
                          <span>
                            Locality & PIN code{" "}
                            <b className="text-[#e66a14]">*</b>
                          </span>
                          <select
                            required
                            className="capitalize"
                            value={accountForm.locality}
                            onChange={(event) =>
                              setAccountForm({
                                ...accountForm,
                                locality: event.target.value,
                              })
                            }
                          >
                            <option value="" disabled>
                              Select your service area
                            </option>
                            {serviceAreas.map((area) => (
                              <option key={area.name} value={area.name}>
                                {capitalizeWords(area.name)} — {area.pin}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <label>
                            <span>
                              House or flat no.{" "}
                              <b className="text-[#e66a14]">*</b>
                            </span>
                            <input
                              required
                              autoComplete="address-line1"
                              className="capitalize"
                              value={accountForm.houseNo}
                              onChange={(event) =>
                                setAccountForm({
                                  ...accountForm,
                                  houseNo: event.target.value,
                                })
                              }
                              placeholder="e.g. Flat 204 / H.No. 4-12"
                            />
                          </label>

                          <label>
                            <span>
                              Street <b className="text-[#e66a14]">*</b>
                            </span>
                            <input
                              required
                              minLength={2}
                              autoComplete="address-line2"
                              className="capitalize"
                              value={accountForm.street}
                              onChange={(event) =>
                                setAccountForm({
                                  ...accountForm,
                                  street: event.target.value,
                                })
                              }
                              placeholder="Street, road or colony name"
                            />
                          </label>
                        </div>

                        <label>
                          <span>
                            Landmark <b className="text-[#e66a14]">*</b>
                          </span>
                          <input
                            required
                            minLength={2}
                            className="capitalize"
                            value={accountForm.landmark}
                            onChange={(event) =>
                              setAccountForm({
                                ...accountForm,
                                landmark: event.target.value,
                              })
                            }
                            placeholder="Nearby temple, school, gate or shop"
                          />
                        </label>

                        {isEditingCustomer ? (
                          <p className="text-xs leading-relaxed text-[#52777a]">
                            Update your contact and delivery details below.
                          </p>
                        ) : (
                          <p className="account-coverage">
                            <Icon name="shield" size={14} /> We’ll email a
                            one-time code to verify your address. Your phone
                            number is saved for delivery updates.
                          </p>
                        )}
                      </>
                    )}
                    {accountMode === "signin" && !isEditingCustomer && (
                      <p className="text-xs leading-relaxed text-[#52777a]">
                        We’ll email you a one-time code to securely sign in to
                        your existing account.
                      </p>
                    )}
                    {isEditingCustomer ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isSavingAccountDetails}
                          onClick={returnToAccountProfile}
                          className="h-11 rounded-full border border-[#9ad3da] bg-[#eff9f9] px-4 text-xs font-extrabold text-[#03444a] transition hover:bg-[#dff2f3] disabled:opacity-60"
                        >
                          Cancel
                        </button>
                        <button
                          className="account-submit"
                          type="submit"
                          disabled={isSavingAccountDetails}
                        >
                          {isSavingAccountDetails ? "Saving…" : "Save details"}
                        </button>
                      </div>
                    ) : (
                      <button className="account-submit" type="submit">
                        {accountMode === "signin"
                          ? "Sign in with email code"
                          : "Verify email & Continue"}
                        <Icon name="arrow" size={16} />
                      </button>
                    )}
                  </form>
                  {accountMode === "signin" && !isEditingCustomer && (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#88a5a7]">
                        <span className="h-px flex-1 bg-[#e2eeee]" />
                        or continue with
                        <span className="h-px flex-1 bg-[#e2eeee]" />
                      </div>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        disabled={isSigningInWithGoogle}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#b9dcde] bg-white px-4 text-xs font-extrabold text-[#03444a] transition hover:border-[#9ad3da] hover:bg-[#f4fbfb] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="text-lg font-extrabold text-[#4285f4]">
                          G
                        </span>
                        {isSigningInWithGoogle
                          ? "Connecting to Google…"
                          : "Continue with Google"}
                      </button>
                      <p className="text-center text-[11px] text-[#668789]">
                        Don’t have an account?{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMode("signup");
                            setCustomerError("");
                          }}
                          className="font-extrabold text-[#007f83] underline"
                        >
                          Sign up
                        </button>
                      </p>
                    </div>
                  )}
                  {!isEditingCustomer && (
                    <div className="mt-4 flex min-w-0 items-center gap-2 border-t border-[#e2eeee] pt-4">
                      <p className="min-w-0 flex-1 truncate text-[11px] text-[#668789]">
                        <strong className="mr-1 text-[#03444a]">
                          Need a hand?
                        </strong>
                        Contact support for account or order help.
                      </p>
                      {supportHref ? (
                        <a
                          href={supportHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Chat with support"
                          title="Chat with support"
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#9ad3da] bg-[#eff9f9] px-3 text-[10px] font-extrabold text-[#03444a] transition hover:bg-[#dff2f3]"
                        >
                          <Icon name="whatsapp" size={14} />
                          Chat
                        </a>
                      ) : (
                        <p className="shrink-0 whitespace-nowrap rounded-full bg-[#eff9f9] px-3 py-2 text-[10px] text-[#668789]">
                          Support unavailable
                        </p>
                      )}
                    </div>
                  )}
                </>
              ))}
          </div>
        </div>
      )}

      {isWhatsAppOrderReviewOpen && whatsappOrderHref && isCustomerSignedIn && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#03444a]/55 p-4 backdrop-blur-[3px]"
          onMouseDown={() => setIsWhatsAppOrderReviewOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="whatsapp-order-review-title"
            className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#cbe5e6] bg-[#f8fdfd] p-5 shadow-[0_20px_60px_rgba(3,68,74,0.28)]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">Order summary</span>
                <h2
                  id="whatsapp-order-review-title"
                  className="font-display mt-1 text-2xl text-[#03444a]"
                >
                  Review your order
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsWhatsAppOrderReviewOpen(false)}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dff2f3] text-[#03444a]"
                aria-label="Close order summary"
              >
                <Icon name="close" size={17} />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-[#d6e9ea] bg-white p-3">
              <strong className="text-sm text-[#03444a]">
                {loggedInCustomerName}
              </strong>
              <p className="mt-1 text-xs text-[#668789]">
                +91 {accountForm.phone}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#668789]">
                {whatsappDeliveryAddress}
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#668789]">
                Items
              </h3>
              <div className="max-h-[30vh] space-y-2 overflow-y-auto pr-1">
                {Object.entries(bundleQuantities).map(
                  ([bundleKey, quantity]) => {
                    const bundleIndex = bundleOffers.findIndex(
                      (bundle, index) =>
                        (bundle.id ?? `bundle-${index}`) === bundleKey,
                    );
                    const bundle = bundleOffers[bundleIndex];
                    if (!bundle) return null;
                    const bundlePrice =
                      bundle.price ?? storefrontContent.bundlePrice;
                    const includedNames = bundle.productIds
                      .map(
                        (id) =>
                          products.find((product) => product.id === id)?.name,
                      )
                      .filter((name): name is string => Boolean(name));
                    return (
                      <div
                        key={`review-bundle-${bundleKey}`}
                        className="flex items-start justify-between gap-3 rounded-xl bg-[#eff9f9] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#03444a]">
                            {bundle.title} × {quantity}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-relaxed text-[#668789]">
                            {includedNames.join(", ")}
                          </p>
                        </div>
                        <strong className="shrink-0 text-xs text-[#03444a]">
                          ₹{bundlePrice * quantity}
                        </strong>
                      </div>
                    );
                  },
                )}
                {products
                  .filter((product) => cart[product.id])
                  .map((product) => (
                    <div
                      key={`review-single-${product.id}`}
                      className="flex items-start justify-between gap-3 rounded-xl bg-[#eff9f9] px-3 py-2"
                    >
                      <p className="min-w-0 text-xs font-bold text-[#03444a]">
                        {product.name} × {cart[product.id]}
                      </p>
                      <strong className="shrink-0 text-xs text-[#03444a]">
                        ₹{product.price * cart[product.id]}
                      </strong>
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#d6e9ea] pt-3 text-xs">
              <div className="flex justify-between gap-3 text-[#668789]">
                <span>Items subtotal</span>
                <span>₹{cartSubtotal}</span>
              </div>
              {bundleSavings > 0 && (
                <div className="flex justify-between gap-3 text-[#00787c]">
                  <span>Bundle savings</span>
                  <span>−₹{bundleSavings}</span>
                </div>
              )}
              <div className="flex justify-between gap-3 text-[#668789]">
                <span>Items total</span>
                <span>₹{cartTotal}</span>
              </div>
              <div className="flex justify-between gap-3 text-[#668789]">
                <span>Delivery charge</span>
                {deliveryFee === 0 ? (
                  <span>
                    <s className="mr-1 text-[#9aadae]">
                      ₹{storefrontContent.deliveryFee}
                    </s>
                    <strong className="text-[#00787c]">FREE</strong>
                  </span>
                ) : (
                  <strong className="text-[#03444a]">₹{deliveryFee}</strong>
                )}
              </div>
              <div className="flex justify-between gap-3 border-t border-[#e4eeee] pt-2 text-sm font-extrabold text-[#03444a]">
                <span>Order total</span>
                <span>₹{grandTotal}</span>
              </div>
              <p className="text-[10px] text-[#668789]">
                Free delivery on orders above ₹
                {storefrontContent.freeDeliveryThreshold}.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsWhatsAppOrderReviewOpen(false)}
                className="h-11 rounded-full border border-[#9ad3da] bg-white px-3 text-xs font-bold text-[#03444a] transition hover:bg-[#eff9f9]"
              >
                Back to cart
              </button>
              <a
                href={whatsappOrderHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsWhatsAppOrderReviewOpen(false)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#25d366] px-3 text-xs font-extrabold text-white transition hover:bg-[#1fb95a]"
              >
                <Icon name="whatsapp" size={16} />
                WhatsApp order
              </a>
            </div>
          </section>
        </div>
      )}

      {showLocationModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03444a]/50 p-4 backdrop-blur-[3px]"
          onMouseDown={() => setShowLocationModal(false)}
        >
          <div
            className="location-modal"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-modal-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dff3f4] text-[#03444a]">
                  <Icon name="pin" size={19} />
                </span>
                <h2
                  id="location-modal-title"
                  className="font-display text-xl text-[#03444a] sm:text-[22px]"
                >
                  {!customerId
                    ? "Set Delivery Location"
                    : customerAddressMode === "saved"
                      ? "Saved addresses"
                      : customerAddressMode === "search"
                        ? "Add a new PIN location"
                        : "Add delivery address"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                className="grid size-8 shrink-0 place-items-center rounded-full border border-[#b9dcde] text-[#416c6f] transition hover:bg-[#eff9f9]"
                aria-label="Close location popup"
              >
                <Icon name="close" size={15} />
              </button>
            </div>

            {(!customerId || customerAddressMode === "search") && (
              <p className="mt-2 text-xs leading-relaxed text-[#52777a]">
                We currently serve nearby{" "}
                <strong className="text-[#03444a]">Bandlaguda Jagir</strong>{" "}
                locations (within ~10 km) to deliver our products promptly.
              </p>
            )}

            {(!customerId || customerAddressMode === "search") && (
              <>
                <div className="location-zone-box">
                  <svg
                    width="22"
                    height="16"
                    viewBox="0 0 24 16"
                    className="shrink-0 rounded-[2px] border border-black/10"
                    aria-hidden="true"
                  >
                    <rect width="24" height="5.33" fill="#FF9933" />
                    <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
                    <rect y="10.67" width="24" height="5.33" fill="#138808" />
                    <circle
                      cx="12"
                      cy="8"
                      r="2"
                      fill="none"
                      stroke="#000080"
                      strokeWidth="1"
                    />
                  </svg>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-[#03444a]">
                    Bandlaguda Jagir Zone · Hyderabad
                  </span>
                  <span className="rounded-full bg-[#e3f5f5] px-2.5 py-1 text-[10px] font-extrabold text-[#00787c]">
                    ~10 km
                  </span>
                </div>

                <div className="relative mt-3">
                  <div
                    className={`location-search-box ${showLocationDropdown ? "active" : ""}`}
                  >
                    <span className="text-[#00a8a8]">
                      <Icon name="search" size={17} />
                    </span>
                    <input
                      type="text"
                      value={locationQuery}
                      onFocus={() => setShowLocationDropdown(true)}
                      onChange={(event) => {
                        setLocationQuery(event.target.value);
                        setPendingLocation(null);
                        setShowLocationDropdown(true);
                      }}
                      placeholder="Type PIN (500086, 500030...) or locality..."
                      aria-label="Search PIN code or nearby Bandlaguda Jagir locality"
                    />
                    {locationQuery ? (
                      <button
                        type="button"
                        onClick={() => {
                          setLocationQuery("");
                          setPendingLocation(null);
                          setShowLocationDropdown(true);
                        }}
                        className="grid size-6 shrink-0 place-items-center rounded-full bg-[#cbdCDD] text-white transition hover:bg-[#9bb6b8]"
                        aria-label="Clear PIN search"
                      >
                        <Icon name="close" size={12} strokeWidth={2.4} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setShowLocationDropdown((current) => !current)
                        }
                        className="grid size-6 shrink-0 place-items-center text-[#52777a]"
                        aria-label="Toggle locality dropdown"
                      >
                        <span
                          className={
                            showLocationDropdown
                              ? "-rotate-90 transition-transform"
                              : "rotate-90 transition-transform"
                          }
                        >
                          <Icon name="chevron" size={15} />
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold text-[#668789]">
                      Supported PINs:
                    </span>
                    {(["500086", "500030", "500091", "500093"] as const).map(
                      (pin) => (
                        <button
                          key={pin}
                          type="button"
                          onClick={() => {
                            setLocationQuery(pin);
                            setPendingLocation(null);
                            setShowLocationDropdown(true);
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                            locationQuery.startsWith(pin)
                              ? "bg-[#e66a14] text-white"
                              : "border border-[#cbe5e6] bg-[#f4fbfb] text-[#03444a] hover:border-[#00a8a8]"
                          }`}
                        >
                          {pin}
                        </button>
                      ),
                    )}
                  </div>

                  {showLocationDropdown && (
                    <div
                      className="location-dropdown"
                      role="listbox"
                      aria-label="Serviceable nearby localities"
                    >
                      {filteredLocations.length ? (
                        filteredLocations.map((area) => {
                          const isPicked = pendingLocation?.name === area.name;
                          return (
                            <button
                              key={area.name}
                              type="button"
                              role="option"
                              aria-selected={isPicked}
                              onClick={() => {
                                if (customerId) {
                                  chooseNewCustomerLocation(area);
                                } else {
                                  setPendingLocation(area);
                                  setLocationQuery(
                                    `${area.pin}, ${capitalizeWords(area.name)}, Hyderabad`,
                                  );
                                  setShowLocationDropdown(false);
                                }
                              }}
                              className={`location-option ${isPicked ? "active" : ""}`}
                            >
                              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#e7f6f7] text-[#03444a]">
                                <Icon name="pin" size={15} />
                              </span>
                              <span className="min-w-0 flex-1 text-left">
                                <strong className="block truncate text-xs font-extrabold text-[#03444a]">
                                  {area.pin}, {capitalizeWords(area.name)}
                                </strong>
                                <small className="block truncate text-[10px] text-[#668789]">
                                  Nearby Bandlaguda Jagir · Hyderabad, Telangana
                                </small>
                              </span>
                              <span className="rounded-full bg-[#fff3ea] px-2 py-0.5 text-[9px] font-extrabold text-[#e66a14]">
                                Deliverable
                              </span>
                            </button>
                          );
                        })
                      ) : (
                        <div className="px-4 py-5 text-center">
                          <p className="text-xs font-bold text-[#03444a]">
                            Not in our current ~10 km service zone
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#648486]">
                            We currently deliver only to nearby Bandlaguda Jagir
                            PIN codes:{" "}
                            <strong>500086, 500030, 500091 & 500093</strong>.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {customerId && customerAddressMode === "saved" && (
              <div className="mt-4">
                {!accountCreated ? (
                  <p className="text-xs text-[#668789]">
                    Loading your saved address…
                  </p>
                ) : (
                  <>
                    <p className="mb-3 text-xs leading-relaxed text-[#52777a]">
                      Choose a saved address or add a new PIN location.
                    </p>
                    {customerAddressError && (
                      <p
                        role="alert"
                        className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                      >
                        {customerAddressError}
                      </p>
                    )}
                    {isLoadingCustomerAddresses && (
                      <p className="mb-3 text-xs text-[#668789]">
                        Loading saved addresses…
                      </p>
                    )}
                    {savedCustomerAddressOptions.length === 0 &&
                      !isLoadingCustomerAddresses && (
                        <p className="mb-3 rounded-xl bg-[#eff9f9] px-3 py-3 text-xs text-[#668789]">
                          No saved address found. Add a PIN location to get
                          started.
                        </p>
                      )}
                    {savedCustomerAddressOptions.length >=
                      MAX_SAVED_CUSTOMER_ADDRESSES && (
                      <p className="mb-3 rounded-xl bg-[#eff9f9] px-3 py-2 text-xs font-semibold text-[#52777a]">
                        You’ve reached the limit of{" "}
                        {MAX_SAVED_CUSTOMER_ADDRESSES} saved addresses.
                      </p>
                    )}
                    <div className="max-h-56 space-y-2 overflow-y-auto">
                      {savedCustomerAddressOptions.map((address) => {
                        const isCurrent =
                          capitalizeWords(address.locality) ===
                            capitalizeWords(accountForm.locality) &&
                          address.pin === selectedLocation.pin &&
                          capitalizeWords(address.houseNo) ===
                            capitalizeWords(accountForm.houseNo) &&
                          capitalizeWords(address.street) ===
                            capitalizeWords(accountForm.street) &&
                          capitalizeWords(address.landmark) ===
                            capitalizeWords(accountForm.landmark);
                        return (
                          <button
                            key={address.id}
                            type="button"
                            disabled={isSavingCustomerAddress}
                            onClick={() =>
                              void selectSavedCustomerAddress(address)
                            }
                            className={`w-full rounded-2xl border p-3 text-left transition ${
                              isCurrent
                                ? "border-[#00a8a8] bg-[#eff9f9]"
                                : "border-[#cbe5e6] bg-white hover:border-[#00a8a8]"
                            } disabled:opacity-60`}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <strong className="text-xs font-extrabold text-[#03444a]">
                                {address.pin},{" "}
                                {capitalizeWords(address.locality)}
                              </strong>
                              <span className="text-[10px] font-bold text-[#007f83]">
                                {isSavingCustomerAddress
                                  ? "Saving…"
                                  : isCurrent
                                    ? "Selected"
                                    : "Use this address"}
                              </span>
                            </span>
                            <span className="mt-1 block text-[11px] leading-relaxed text-[#668789]">
                              {capitalizeWords(address.addressLine)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={beginAddingCustomerAddress}
                      disabled={
                        isLoadingCustomerAddresses ||
                        savedCustomerAddressOptions.length >=
                          MAX_SAVED_CUSTOMER_ADDRESSES
                      }
                      className="location-confirm-btn mt-4 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savedCustomerAddressOptions.length >=
                      MAX_SAVED_CUSTOMER_ADDRESSES
                        ? "Address limit reached"
                        : "Add a new pin location"}
                    </button>
                  </>
                )}
              </div>
            )}

            {customerId && customerAddressMode === "search" && (
              <button
                type="button"
                onClick={() => {
                  setCustomerAddressError("");
                  setCustomerAddressMode("saved");
                  setShowLocationDropdown(false);
                }}
                className="mt-4 w-full rounded-full border border-[#9ad3da] bg-[#eff9f9] px-4 py-3 text-xs font-extrabold text-[#03444a]"
              >
                Back to saved addresses
              </button>
            )}

            {customerId &&
              customerAddressMode === "address" &&
              pendingLocation && (
                <form
                  className="account-form mt-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setCustomerAddressError("");
                    startOtpVerification("address");
                  }}
                >
                  <p className="rounded-xl bg-[#eff9f9] px-3 py-2 text-xs font-semibold text-[#03444a]">
                    New location: {pendingLocation.pin},{" "}
                    {capitalizeWords(pendingLocation.name)}
                  </p>
                  {customerAddressError && (
                    <p
                      role="alert"
                      className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700"
                    >
                      {customerAddressError}
                    </p>
                  )}
                  <label>
                    <span>
                      House or flat no. <b className="text-[#e66a14]">*</b>
                    </span>
                    <input
                      required
                      maxLength={100}
                      autoComplete="address-line1"
                      value={newCustomerAddress.houseNo}
                      onChange={(event) =>
                        setNewCustomerAddress({
                          ...newCustomerAddress,
                          houseNo: event.target.value,
                        })
                      }
                      placeholder="e.g. Flat 204 / H.No. 4-12"
                    />
                  </label>
                  <label>
                    <span>
                      Street <b className="text-[#e66a14]">*</b>
                    </span>
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={newCustomerAddress.street}
                      onChange={(event) =>
                        setNewCustomerAddress({
                          ...newCustomerAddress,
                          street: event.target.value,
                        })
                      }
                      placeholder="Street, road or colony name"
                    />
                  </label>
                  <label>
                    <span>
                      Landmark <b className="text-[#e66a14]">*</b>
                    </span>
                    <input
                      required
                      minLength={2}
                      maxLength={150}
                      value={newCustomerAddress.landmark}
                      onChange={(event) =>
                        setNewCustomerAddress({
                          ...newCustomerAddress,
                          landmark: event.target.value,
                        })
                      }
                      placeholder="Nearby temple, school, gate or shop"
                    />
                  </label>
                  <p className="text-xs leading-relaxed text-[#668789]">
                    We’ll email a one-time code to{" "}
                    {verifiedEmail || accountForm.email} to confirm this
                    address.
                  </p>
                  <button className="location-confirm-btn" type="submit">
                    Confirm with email code
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerAddressMode("search")}
                    className="text-center text-xs font-extrabold text-[#007f83] hover:underline"
                  >
                    Choose a different PIN
                  </button>
                </form>
              )}

            {!customerId && (
              <button
                type="button"
                disabled={!pendingLocation && filteredLocations.length !== 1}
                onClick={confirmLocationSelection}
                className="location-confirm-btn"
              >
                Confirm
              </button>
            )}
          </div>
        </div>
      )}

      {otpFlow && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#03444a]/55 p-4 backdrop-blur-[3px]"
          onMouseDown={cancelOtpVerification}
        >
          <form
            className="otp-modal"
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={handleVerifyOtp}
            role="dialog"
            aria-modal="true"
            aria-labelledby="otp-modal-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#dff3f4] text-[#03444a]">
                  <Icon name="shield" size={21} />
                </span>
                <div>
                  <span className="eyebrow">
                    {isGoogleLinkingPending
                      ? "Google account linking"
                      : otpFlow === "address"
                        ? "New address confirmation"
                        : "Account verification"}
                  </span>
                  <h2
                    id="otp-modal-title"
                    className="font-display text-xl text-[#03444a]"
                  >
                    {isGoogleLinkingPending
                      ? "Connect Google Account"
                      : "Verify Email Code"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={cancelOtpVerification}
                className="grid size-8 shrink-0 place-items-center rounded-full border border-[#b9dcde] text-[#416c6f] transition hover:bg-[#eff9f9]"
                aria-label="Close OTP popup"
              >
                <Icon name="close" size={15} />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#52777a]">
              {isGoogleLinkingPending
                ? "To securely connect Google to your existing customer account, enter the verification code sent to "
                : "We’ve sent a six-digit verification code to "}
              <strong className="text-[#03444a]">
                {otpEmail || accountForm.email}
              </strong>
              .{" "}
              <button
                type="button"
                onClick={cancelOtpVerification}
                className="font-extrabold text-[#007f83] underline"
              >
                Edit email
              </button>
            </p>

            <div
              className="otp-inputs"
              role="group"
              aria-label="6-digit email code"
            >
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    otpInputRefs.current[index] = element;
                  }}
                  disabled={isSendingOtp || isVerifyingOtp}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  aria-label={`OTP digit ${index + 1}`}
                  onPaste={(event) => {
                    const pasted = event.clipboardData
                      .getData("text")
                      .replace(/\D/g, "")
                      .slice(0, 4);
                    if (pasted.length > 0) {
                      event.preventDefault();
                      const next = ["", "", "", "", "", ""];
                      pasted.split("").forEach((char, i) => {
                        next[i] = char;
                      });
                      setOtpDigits(next);
                      setOtpError("");
                      otpInputRefs.current[
                        Math.min(5, pasted.length - 1)
                      ]?.focus();
                    }
                  }}
                  onChange={(event) => {
                    const value = event.target.value
                      .replace(/\D/g, "")
                      .slice(-1);
                    const next = [...otpDigits];
                    next[index] = value;
                    setOtpDigits(next);
                    setOtpError("");
                    if (value && index < 5) {
                      otpInputRefs.current[index + 1]?.focus();
                    }
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Backspace" &&
                      !otpDigits[index] &&
                      index > 0
                    ) {
                      otpInputRefs.current[index - 1]?.focus();
                    }
                  }}
                />
              ))}
            </div>

            {otpError && (
              <p className="mt-2.5 rounded-xl bg-[#fff2eb] px-3 py-2 text-center text-[11px] font-bold text-[#c9560a]">
                {otpError}
              </p>
            )}

            <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#5f7f81]">
              <span>Didn’t receive the email?</span>
              {otpTimer > 0 ? (
                <strong className="text-[#03444a]">
                  Resend in {otpTimer}s
                </strong>
              ) : (
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={isSendingOtp}
                  className="font-extrabold text-[#e66a14] hover:underline"
                >
                  {isSendingOtp ? "Sending…" : "Resend code"}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={
                otpDigits.join("").length < 6 || isSendingOtp || isVerifyingOtp
              }
              className="otp-verify-btn"
            >
              <span>
                {isVerifyingOtp
                  ? "Verifying…"
                  : otpFlow === "account"
                    ? "Verify & Save Account"
                    : otpFlow === "address"
                      ? "Confirm New Address"
                      : isGoogleLinkingPending
                        ? "Verify & Connect Google"
                        : "Sign in"}
              </span>
              <Icon name="check" size={17} strokeWidth={2.3} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
