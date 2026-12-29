import { Icon } from "../../../components/ui/Icon";
import { capitalizeWords } from "../../../lib/textFormatting";
import { useStorefrontContext } from "../context/StorefrontContext";

export function CheckoutPage() {
  const {
    query,
    setQuery,
    activePage,
    setActivePage,
    activePanel,
    setActivePanel,
    setCustomerError,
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
    accountForm,
    setAccountForm,
    savedCustomerAddressOptions,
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
    otpDigits,
    setOtpDigits,
    otpError,
    setOtpError,
    otpTimer,
    setOtpTimer,
    verifiedEmail,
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
    resendOtp,
    finalizeOrderPlacement,
    handleAddressStepSubmit,
    handlePaymentSubmit,
    handleVerifyOtp,
    chooseCheckoutAddress,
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

  if (activePage.type !== "checkout") return null;

  return (
    <section className="px-4 pt-4 sm:px-6 sm:pt-6">
      {orderError && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-[#fff2eb] px-4 py-3 text-xs font-bold text-[#c9560a]"
        >
          We could not save your order: {orderError}
        </p>
      )}
      <div className="inner-topbar">
        <button
          className="back-button"
          onClick={() => {
            if (!placedOrder && checkoutStep === "payment") {
              setCheckoutStep("address");
            } else {
              setActivePage(activePage.returnTo);
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <Icon name="back" size={16} />
          <span>
            {!placedOrder && checkoutStep === "payment"
              ? "Back to address"
              : "Continue shopping"}
          </span>
        </button>
        {!placedOrder && cartCount > 0 && checkoutStep === "address" && (
          <button
            className="inner-switch-btn"
            onClick={() => setActivePanel("cart")}
          >
            <Icon name="cart" size={14} />
            <span>Edit cart ({cartCount})</span>
          </button>
        )}
        {!placedOrder && checkoutStep === "payment" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f5f5] px-3 py-1.5 text-[10px] font-extrabold text-[#00787c]">
            <Icon name="shield" size={13} /> Account verified
          </span>
        )}
      </div>

      {!placedOrder && cartCount > 0 && (
        <div className="checkout-stepper" aria-label="Checkout progress">
          <div
            className={`checkout-step ${checkoutStep === "address" ? "active" : "done"}`}
          >
            <span>
              {checkoutStep === "payment" ? (
                <Icon name="check" size={12} strokeWidth={2.6} />
              ) : (
                "1"
              )}
            </span>
            <strong>Address</strong>
          </div>
          <i className={checkoutStep === "payment" ? "done" : ""} />
          <div
            className={`checkout-step ${checkoutStep === "payment" ? "active" : ""}`}
          >
            <span>2</span>
            <strong>Payment</strong>
          </div>
        </div>
      )}

      {placedOrder ? (
        <div className="checkout-success-card">
          <span className="checkout-success-badge">
            <Icon name="check" size={30} strokeWidth={2.4} />
          </span>
          <span className="eyebrow">Order placed · {placedOrder.orderId}</span>
          <h1 className="font-display mt-1 text-2xl text-[#03444a] sm:text-3xl">
            Thank you, {capitalizeWords(placedOrder.name)}!
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#52777a] sm:text-sm">
            Your test order of{" "}
            <strong>
              {placedOrder.itemCount}{" "}
              {placedOrder.itemCount === 1 ? "item" : "items"}
            </strong>{" "}
            has been confirmed for doorstep delivery in{" "}
            <strong>
              {capitalizeWords(placedOrder.locality)} ({placedOrder.pin})
            </strong>
            .
          </p>

          <div className="checkout-receipt">
            <div>
              <span>Delivery address</span>
              <strong>{capitalizeWords(placedOrder.addressLine)}</strong>
              <small>
                {capitalizeWords(placedOrder.locality)}, Hyderabad —{" "}
                {placedOrder.pin} · +91 {placedOrder.phone}
              </small>
            </div>
            <div className="checkout-receipt-meta">
              <div>
                <span>Payment mode</span>
                <strong>
                  {placedOrder.paymentMethod === "upi_now"
                    ? `Paid via UPI (${selectedUpiApp})`
                    : placedOrder.paymentMethod === "upi_qr"
                      ? "UPI QR on Delivery"
                      : "Cash on Delivery"}
                </strong>
              </div>
              <div>
                <span>
                  {placedOrder.paymentMethod === "upi_now"
                    ? "Amount paid"
                    : "Total payable"}
                </span>
                <strong className="text-[#e66a14]">₹{placedOrder.total}</strong>
              </div>
            </div>
            {placedOrder.savings > 0 && (
              <p className="rounded-xl bg-[#e3f5f5] px-3 py-2 text-center text-[11px] font-bold text-[#00787c]">
                You saved ₹{placedOrder.savings} with 99 Jagir Launch Bundles!
              </p>
            )}
          </div>

          <p className="mt-4 text-[11px] text-[#789496]">
            Sample checkout flow — order details are not stored on a server.
          </p>
          <button
            type="button"
            onClick={() => goHome()}
            className="mx-auto mt-5 flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-[#03444a] px-6 text-xs font-extrabold text-white shadow-[0_8px_20px_rgba(3,68,74,0.22)] sm:text-sm"
          >
            <span>Back to Main Store</span>
            <Icon name="arrow" size={16} />
          </button>
        </div>
      ) : cartCount === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#9acdd0] bg-white/80 px-6 py-14 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#d6eff0] text-[#03444a]">
            <Icon name="bag" size={25} />
          </span>
          <h2 className="font-display mt-4 text-2xl text-[#03444a]">
            Your checkout basket is empty
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#648486]">
            Add items from our ₹199, ₹99, ₹79, ₹49 or ₹249 Bundle stores to
            proceed with checkout.
          </p>
          <button
            type="button"
            onClick={() => goHome()}
            className="mt-5 rounded-full bg-[#03444a] px-6 py-2.5 text-xs font-bold text-white"
          >
            Browse store items
          </button>
        </div>
      ) : checkoutStep === "address" ? (
        <form className="checkout-grid" onSubmit={handleAddressStepSubmit}>
          <div className="space-y-4">
            <div className="checkout-card">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <span className="eyebrow">Step 1 · Local zone (~10 km)</span>
                  <h1 className="font-display mt-0.5 text-xl text-[#03444a] sm:text-2xl">
                    Delivery Address
                  </h1>
                </div>
                {accountCreated && !isEditingCheckoutAddress ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingCheckoutAddress(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#9ad3da] bg-[#eff9f9] px-3.5 py-1.5 text-xs font-extrabold text-[#03444a] transition hover:border-[#00a8a8]"
                  >
                    <Icon name="edit" size={13} />
                    <span>Edit</span>
                  </button>
                ) : (
                  <span className="rounded-full bg-[#e3f5f5] px-3 py-1 text-[10px] font-extrabold text-[#00787c]">
                    Bandlaguda Zone
                  </span>
                )}
              </div>

              {accountCreated && !isEditingCheckoutAddress ? (
                <div className="saved-address-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#dff3f4] text-[#03444a]">
                        <Icon name="pin" size={17} />
                      </span>
                      <div>
                        <strong className="block text-sm font-extrabold text-[#03444a]">
                          {capitalizeWords(accountForm.name)}
                        </strong>
                        <span className="text-[11px] font-semibold text-[#52777a]">
                          +91 {accountForm.phone} · {accountForm.email}
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#fff3ea] px-2.5 py-1 text-[9.5px] font-extrabold uppercase tracking-wide text-[#e66a14]">
                      Saved profile
                    </span>
                  </div>

                  <div className="mt-3.5 rounded-xl border border-[#d7ecee] bg-white p-3.5 text-xs leading-relaxed text-[#234d50]">
                    <p className="font-bold text-[#03444a]">
                      {capitalizeWords(accountForm.houseNo)},{" "}
                      {capitalizeWords(accountForm.street)}
                    </p>
                    <p className="mt-0.5 text-[#52777a]">
                      Landmark: {capitalizeWords(accountForm.landmark)}
                    </p>
                    <p className="mt-1 font-extrabold text-[#00787c]">
                      {capitalizeWords(accountForm.locality)}, Hyderabad — PIN{" "}
                      {serviceAreas.find(
                        (area) => area.name === accountForm.locality,
                      )?.pin || selectedLocation.pin}
                    </p>
                  </div>
                  {savedCustomerAddressOptions.length > 1 && (
                    <fieldset className="mt-4">
                      <legend className="mb-2 text-xs font-extrabold text-[#03444a]">
                        Choose a delivery address
                      </legend>
                      <div role="radiogroup" className="space-y-2">
                        {savedCustomerAddressOptions.map((address) => {
                          const isSelected =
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
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => chooseCheckoutAddress(address)}
                              className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                                isSelected
                                  ? "border-[#00a8a8] bg-[#eff9f9]"
                                  : "border-[#cbe5e6] bg-white hover:border-[#00a8a8]"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${
                                  isSelected
                                    ? "border-[#007f83] bg-[#007f83] text-white"
                                    : "border-[#9bbfc1] bg-white"
                                }`}
                              >
                                {isSelected && <Icon name="check" size={11} />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-xs font-extrabold text-[#03444a]">
                                  {address.pin},{" "}
                                  {capitalizeWords(address.locality)}
                                </span>
                                <span className="mt-1 block text-[11px] leading-relaxed text-[#668789]">
                                  {capitalizeWords(address.addressLine)}
                                </span>
                              </span>
                              {isSelected && (
                                <span className="text-[10px] font-bold text-[#007f83]">
                                  Selected
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}
                </div>
              ) : (
                <div className="account-form">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
                        placeholder="Receiver full name"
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
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <label>
                      <span>
                        Email ID <b className="text-[#e66a14]">*</b>
                      </span>
                      <input
                        required
                        type="email"
                        autoComplete="email"
                        readOnly={accountCreated}
                        value={accountForm.email}
                        onChange={(event) =>
                          setAccountForm({
                            ...accountForm,
                            email: event.target.value,
                          })
                        }
                        placeholder="name@example.com"
                      />
                    </label>

                    <label>
                      <span>
                        Locality & PIN code <b className="text-[#e66a14]">*</b>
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
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <label>
                      <span>
                        House or flat no. <b className="text-[#e66a14]">*</b>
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

                  {accountCreated && isEditingCheckoutAddress && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            accountForm.name.trim().length >= 2 &&
                            accountForm.phone.length === 10 &&
                            accountForm.email.includes("@") &&
                            accountForm.locality &&
                            accountForm.houseNo.trim() &&
                            accountForm.street.trim().length >= 2 &&
                            accountForm.landmark.trim().length >= 2
                          ) {
                            setIsEditingCheckoutAddress(false);
                          }
                        }}
                        className="rounded-full bg-[#dff3f4] px-4 py-2 text-xs font-extrabold text-[#03444a] transition hover:bg-[#cbe9eb]"
                      >
                        Save address details
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="checkout-summary-col">
            <div className="checkout-card">
              <div className="flex items-center justify-between border-b border-[#dceef0] pb-3">
                <div>
                  <span className="eyebrow">Order review</span>
                  <h2 className="font-display mt-0.5 text-xl text-[#03444a]">
                    Order Summary ({cartCount}{" "}
                    {cartCount === 1 ? "item" : "items"})
                  </h2>
                </div>
              </div>

              {cartTotal <= storefrontContent.freeDeliveryThreshold ? (
                <div className="mt-3 rounded-xl border border-[#b9dcde] bg-[#eff9f9] px-3 py-2 text-[11px] font-semibold text-[#03444a]">
                  Add{" "}
                  <strong className="text-[#e66a14]">
                    ₹{storefrontContent.freeDeliveryThreshold + 1 - cartTotal}
                  </strong>{" "}
                  more for <strong>FREE delivery</strong>.
                </div>
              ) : (
                <div className="mt-3 rounded-xl bg-[#e3f5f5] px-3 py-2 text-[11px] font-bold text-[#00787c]">
                  Unlocked FREE doorstep delivery on your order!
                </div>
              )}

              <div className="mt-3 max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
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
                    const bundleProducts = bundle.productIds.map(
                      (id) => products.find((product) => product.id === id)!,
                    );
                    return (
                      <div
                        key={`chk-bundle-${bundleKey}`}
                        className="rounded-2xl border border-[#9ad3da] bg-[#f6fcfc] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-[#e66a14]">
                              ₹{bundlePrice} Bundle × {quantity}
                            </span>
                            <h3 className="text-xs font-extrabold text-[#03444a]">
                              {bundle.title}
                            </h3>
                          </div>
                          <div className="text-right">
                            <span className="mr-1.5 text-[10px] text-[#8ca5a7] line-through">
                              ₹{originalPrice * quantity}
                            </span>
                            <strong className="font-display text-sm text-[#03444a]">
                              ₹{bundlePrice * quantity}
                            </strong>
                          </div>
                        </div>
                        <p className="mt-1.5 text-[10px] leading-relaxed text-[#52777a]">
                          {bundleProducts.map((item) => item.name).join(" + ")}
                        </p>
                      </div>
                    );
                  },
                )}

                {products
                  .filter((product) => cart[product.id])
                  .map((product) => (
                    <div
                      key={`chk-item-${product.id}`}
                      className="flex items-center gap-2.5 rounded-xl border border-[#dceef0] bg-white p-2.5"
                    >
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-xl tone-${product.tone}`}
                      >
                        <Icon name={product.icon} size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-bold text-[#03444a]">
                          {product.name}
                        </h3>
                        <p className="text-[10px] text-[#648486]">
                          ₹{product.price} × {cart[product.id]}
                        </p>
                      </div>
                      <strong className="font-display text-sm text-[#03444a]">
                        ₹{product.price * cart[product.id]}
                      </strong>
                    </div>
                  ))}
              </div>

              <div className="mt-4 space-y-2 border-t border-[#dceef0] pt-3.5 text-xs">
                <div className="flex items-center justify-between text-[#52777a]">
                  <span>Items total</span>
                  <strong>₹{cartSubtotal}</strong>
                </div>
                {bundleSavings > 0 && (
                  <div className="flex items-center justify-between font-bold text-[#00787c]">
                    <span>Launch bundle discount</span>
                    <span>−₹{bundleSavings}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#52777a]">
                  <span>Delivery fee</span>
                  {deliveryFee === 0 ? (
                    <span>
                      <s className="mr-1 text-[#8ca5a7]">
                        ₹{storefrontContent.deliveryFee}
                      </s>
                      <strong className="text-[#00787c]">FREE</strong>
                    </span>
                  ) : (
                    <strong>₹{deliveryFee}</strong>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-[#dceef0] pt-2.5 text-sm">
                  <strong className="text-[#03444a]">Grand total</strong>
                  <strong className="font-display text-xl text-[#e66a14]">
                    ₹{grandTotal}
                  </strong>
                </div>
              </div>

              <button
                type={accountCreated ? "submit" : "button"}
                onClick={() => {
                  if (accountCreated) return;
                  setCustomerError(
                    "Please sign in or register with your verified customer account before checkout.",
                  );
                  setActivePanel("account");
                }}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#03444a] px-6 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(3,68,74,0.22)] transition hover:bg-[#00666a]"
              >
                <Icon name="shield" size={17} />
                <span>
                  {accountCreated
                    ? "Continue to Payment"
                    : "Sign in or Register to Continue"}
                </span>
                <Icon name="arrow" size={16} />
              </button>
              <p className="mt-2.5 text-center text-[10px] font-semibold text-[#668789]">
                {accountCreated
                  ? "Your verified account is ready. No additional email code is needed at checkout."
                  : "Checkout requires a verified customer account. Sign in or register to continue."}
              </p>
            </div>
          </div>
        </form>
      ) : (
        <form className="checkout-grid" onSubmit={handlePaymentSubmit}>
          <div className="space-y-4">
            <div className="checkout-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-[#dff3f4] text-[#03444a]">
                    <Icon name="pin" size={17} />
                  </span>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#00787c]">
                      Delivering to · {verifiedEmail || accountForm.email}{" "}
                      (account verified)
                    </span>
                    <h2 className="mt-0.5 text-sm font-extrabold text-[#03444a]">
                      {capitalizeWords(accountForm.name)}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#52777a]">
                      {capitalizeWords(accountForm.houseNo)},{" "}
                      {capitalizeWords(accountForm.street)}, Landmark:{" "}
                      {capitalizeWords(accountForm.landmark)} ·{" "}
                      {capitalizeWords(accountForm.locality)} (
                      {serviceAreas.find(
                        (area) => area.name === accountForm.locality,
                      )?.pin || selectedLocation.pin}
                      )
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutStep("address");
                    setIsEditingCheckoutAddress(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#b9dcde] bg-[#f4fbfb] px-3 py-1.5 text-[11px] font-extrabold text-[#03444a]"
                >
                  <Icon name="edit" size={12} />
                  <span>Edit</span>
                </button>
              </div>
            </div>

            <div className="checkout-card">
              <span className="eyebrow">Step 2 · Complete bill payment</span>
              <h1 className="font-display mt-0.5 text-xl text-[#03444a] sm:text-2xl">
                Choose Payment Option
              </h1>

              <div className="mt-4 space-y-3">
                <div
                  onClick={() => setPaymentMethod("upi_now")}
                  className={`payment-option w-full cursor-pointer flex-col ${paymentMethod === "upi_now" ? "active" : ""}`}
                >
                  <div className="flex w-full items-start gap-2.5">
                    <span className="payment-radio" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong>Pay Now via UPI</strong>
                        <span className="rounded-full bg-[#e3f5f5] px-2.5 py-0.5 text-[9.5px] font-extrabold text-[#00787c]">
                          Instant
                        </span>
                      </div>
                      <small>
                        Pay ₹{grandTotal} using Google Pay, PhonePe, Paytm or
                        UPI ID
                      </small>
                    </div>
                  </div>

                  {paymentMethod === "upi_now" && (
                    <div
                      className="mt-3 w-full border-t border-[#f0d8c8] pt-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex flex-wrap gap-2">
                        {(["GPay", "PhonePe", "Paytm"] as const).map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => setSelectedUpiApp(app)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                              selectedUpiApp === app
                                ? "bg-[#03444a] text-white shadow-xs"
                                : "border border-[#cbe5e6] bg-white text-[#03444a]"
                            }`}
                          >
                            {app}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(event) => setUpiId(event.target.value)}
                        placeholder={`Optional UPI ID (e.g. ${accountForm.phone || "mobile"}@upi)`}
                        className="mt-2.5 w-full rounded-xl border border-[#c3e1e3] bg-white px-3 py-2 text-xs text-[#163f43] outline-none focus:border-[#00a8a8]"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("upi_qr")}
                  className={`payment-option w-full ${paymentMethod === "upi_qr" ? "active" : ""}`}
                >
                  <span className="payment-radio" />
                  <div>
                    <strong>Scan UPI QR on Delivery</strong>
                    <small>
                      Scan our delivery partner’s QR code when your basket
                      arrives
                    </small>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!isCodEligible}
                  onClick={() => {
                    if (isCodEligible) setPaymentMethod("cod");
                  }}
                  className={`payment-option w-full ${paymentMethod === "cod" ? "active" : ""}`}
                >
                  <span className="payment-radio" />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong>Cash on Delivery (COD)</strong>
                      {!isCodEligible && (
                        <span className="rounded-full bg-[#eef4f4] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#6c898b]">
                          Min. ₹{storefrontContent.codMinimum}
                        </span>
                      )}
                    </div>
                    <small>
                      {isCodEligible
                        ? "Pay cash at your doorstep when your basket arrives"
                        : `Disabled below ₹${storefrontContent.codMinimum} · Add ₹${storefrontContent.codMinimum - cartTotal} more to enable COD`}
                    </small>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="checkout-summary-col">
            <div className="checkout-card">
              <span className="eyebrow">Final bill summary</span>
              <h2 className="font-display mt-0.5 text-xl text-[#03444a]">
                Bill to Pay
              </h2>

              <div className="mt-4 space-y-2.5 border-t border-[#dceef0] pt-3.5 text-xs">
                <div className="flex items-center justify-between text-[#52777a]">
                  <span>Basket items ({cartCount})</span>
                  <strong>₹{cartSubtotal}</strong>
                </div>
                {bundleSavings > 0 && (
                  <div className="flex items-center justify-between font-bold text-[#00787c]">
                    <span>Launch bundle discount</span>
                    <span>−₹{bundleSavings}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#52777a]">
                  <span>Delivery fee</span>
                  {deliveryFee === 0 ? (
                    <span>
                      <s className="mr-1 text-[#8ca5a7]">
                        ₹{storefrontContent.deliveryFee}
                      </s>
                      <strong className="text-[#00787c]">FREE</strong>
                    </span>
                  ) : (
                    <strong>₹{deliveryFee}</strong>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-[#dceef0] pt-3 text-sm">
                  <strong className="text-[#03444a]">Amount payable</strong>
                  <strong className="font-display text-2xl text-[#e66a14]">
                    ₹{grandTotal}
                  </strong>
                </div>
              </div>

              <button
                type="submit"
                className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e66a14] px-6 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(230,106,20,0.28)] transition hover:bg-[#cf5b0c]"
              >
                <span>
                  {paymentMethod === "upi_now"
                    ? `Pay ₹${grandTotal} via ${selectedUpiApp}`
                    : `Place Order · ₹${grandTotal}`}
                </span>
                <Icon name="check" size={17} strokeWidth={2.3} />
              </button>
              <p className="mt-2.5 text-center text-[10px] font-semibold text-[#668789]">
                Test payment step — no real money will be charged.
              </p>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
