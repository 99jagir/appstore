import { Icon } from "../../../components/ui/Icon";
import { ProductCard } from "../components/ProductCard";
import { useStorefrontContext } from "../context/StorefrontContext";

export function ProductDetailsPage() {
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
    setAccountCreated,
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

  if (activePage.type !== "product" || !selectedProduct) return null;

  return (
    <section className="px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="inner-topbar">
        <button className="back-button" onClick={goBackFromProduct}>
          <Icon name="back" size={16} />
          <span>
            {activePage.returnTo.type === "home"
              ? "Back to main"
              : activePage.returnTo.type === "price"
                ? `Back to ₹${activePage.returnTo.price} Store`
                : activePage.returnTo.type === "category"
                  ? `Back to ${activePage.returnTo.category}`
                  : "Back to bundles"}
          </span>
        </button>
        <button
          className="inner-switch-btn"
          onClick={() => openCategoryPage(selectedProduct.category)}
        >
          <Icon name={selectedProduct.icon} size={14} />
          <span>{selectedProduct.category}</span>
        </button>
      </div>

      <div className="pdp-card">
        <div className="pdp-gallery-col">
          <div className="pdp-stage">
            <div
              className={`pdp-slide ${activeProductSlide === 0 ? "active" : ""} tone-${selectedProduct.tone}`}
            >
              <span className="pdp-view-chip">View 1 · Front studio</span>
              <span className="pdp-badge-pill">{selectedProduct.badge}</span>
              <div className="pdp-studio-pedestal">
                <div className="pdp-studio-emblem">
                  <Icon name={selectedProduct.icon} size={64} strokeWidth={1.35} />
                </div>
                <span className="pdp-studio-tag">99 Jagir · ₹{selectedProduct.price}</span>
              </div>
            </div>

            <div className={`pdp-slide pdp-slide-pack ${activeProductSlide === 1 ? "active" : ""}`}>
              <span className="pdp-view-chip">View 2 · Pack & measure</span>
              <span className="pdp-badge-pill">Net {selectedProduct.detail}</span>
              <div className="pdp-pack-card">
                <span className={`pdp-pack-icon tone-${selectedProduct.tone}`}>
                  <Icon name={selectedProduct.icon} size={42} strokeWidth={1.5} />
                </span>
                <strong>{selectedProduct.detail}</strong>
                <small>{selectedProduct.category} · Shelf-stable pack</small>
              </div>
            </div>

            <div
              className={`pdp-slide pdp-slide-lifestyle ${activeProductSlide === 2 ? "active" : ""}`}
            >
              <img
                src={getSceneImageForCategory(selectedProduct.category)}
                alt={activeProductSlide === 2 ? `${selectedProduct.name} in-home presentation` : ""}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#03444a]/90 via-[#03444a]/45 to-[#03444a]/20" />
              <span className="pdp-view-chip">View 3 · In-home look</span>
              <div className="pdp-lifestyle-overlay">
                <span className={`pdp-lifestyle-icon tone-${selectedProduct.tone}`}>
                  <Icon name={selectedProduct.icon} size={30} />
                </span>
                <div>
                  <strong>{selectedProduct.name}</strong>
                  <small>Everyday home & pantry styling</small>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="pdp-nav-arrow left-3"
              onClick={() => setActiveProductSlide((current) => (current + 2) % 3)}
              aria-label="Previous product view"
            >
              <span className="rotate-180">
                <Icon name="chevron" size={16} />
              </span>
            </button>
            <button
              type="button"
              className="pdp-nav-arrow right-3"
              onClick={() => setActiveProductSlide((current) => (current + 1) % 3)}
              aria-label="Next product view"
            >
              <Icon name="chevron" size={16} />
            </button>

            <div className="pdp-dots" aria-label="Choose product image view">
              {[0, 1, 2].map((slideIndex) => (
                <button
                  key={slideIndex}
                  type="button"
                  onClick={() => setActiveProductSlide(slideIndex)}
                  className={activeProductSlide === slideIndex ? "active" : ""}
                  aria-label={`View image ${slideIndex + 1}`}
                  aria-current={activeProductSlide === slideIndex ? "true" : undefined}
                />
              ))}
            </div>
          </div>

          <div className="pdp-thumbs" role="tablist" aria-label="Product views">
            {[
              { label: "Front view", sub: "Studio" },
              { label: "Pack detail", sub: selectedProduct.detail },
              { label: "In-home", sub: "Lifestyle" },
            ].map((thumb, index) => (
              <button
                key={thumb.label}
                type="button"
                onClick={() => setActiveProductSlide(index)}
                className={`pdp-thumb ${activeProductSlide === index ? "active" : ""}`}
              >
                <span
                  className={`pdp-thumb-swatch ${index === 0 ? `tone-${selectedProduct.tone}` : index === 1 ? "bg-[#dff3f4] text-[#03444a]" : "bg-[#03444a] text-white"}`}
                >
                  <Icon name={index === 2 ? "sparkle" : selectedProduct.icon} size={16} />
                </span>
                <span>
                  <strong>{thumb.label}</strong>
                  <small>{thumb.sub}</small>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="pdp-info-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#dff3f4] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#03444a]">
              {selectedProduct.category}
            </span>
            <span className="rounded-full bg-[#fff1e6] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#e66a14]">
              {selectedProduct.badge}
            </span>
          </div>

          <h1 className="font-display mt-3 text-2xl text-[#03444a] sm:text-3xl">
            {selectedProduct.name}
          </h1>
          <p className="mt-1 text-xs font-semibold text-[#5f7f81]">
            Pack size: {selectedProduct.detail}
          </p>

          <div className="pdp-price-row">
            <div className="flex items-baseline gap-2.5">
              <strong className="font-display text-3xl text-[#e66a14]">
                ₹{selectedProduct.price}
              </strong>
              <span className="text-sm font-semibold text-[#88a2a3] line-through">
                ₹{selectedProduct.oldPrice}
              </span>
            </div>
            <span className="rounded-full bg-[#e3f5f5] px-3 py-1 text-[11px] font-extrabold text-[#00787c]">
              Save ₹{selectedProduct.oldPrice - selectedProduct.price}
            </span>
          </div>

          <div className="mt-4 border-t border-[#dceef0] pt-4">
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#03444a]">
              About this item
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#416c6f]">
              {selectedProduct.description}
            </p>
          </div>

          <div className="pdp-highlights">
            <div>
              <span>Net pack</span>
              <strong>{selectedProduct.detail}</strong>
            </div>
            <div>
              <span>Price store</span>
              <strong>₹{selectedProduct.price} Store</strong>
            </div>
            <div>
              <span>Storage</span>
              <strong>Shelf-stable</strong>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2.5">
            {(cart[selectedProduct.id] || 0) === 0 ? (
              <button
                type="button"
                onClick={() => updateCart(selectedProduct.id, 1)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#03444a] px-5 text-xs font-extrabold text-white shadow-[0_6px_16px_rgba(3,68,74,0.2)] transition hover:bg-[#023338] sm:text-sm"
              >
                <Icon name="plus" size={16} />
                <span>Add to cart · ₹{selectedProduct.price}</span>
              </button>
            ) : (
              <>
                <div className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-[#03444a] bg-[#eff9f9] px-1.5 text-[#03444a] sm:gap-2.5 sm:px-2">
                  <button
                    type="button"
                    onClick={() => updateCart(selectedProduct.id, -1)}
                    className="grid size-8 place-items-center rounded-full bg-white shadow-xs"
                    aria-label="Decrease quantity"
                  >
                    <Icon name="minus" size={13} />
                  </button>
                  <span className="min-w-[54px] whitespace-nowrap px-1 text-center text-[11px] font-extrabold sm:min-w-[64px] sm:text-xs">
                    {cart[selectedProduct.id]} in cart
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCart(selectedProduct.id, 1)}
                    className="grid size-8 place-items-center rounded-full bg-white shadow-xs"
                    aria-label="Increase quantity"
                  >
                    <Icon name="plus" size={13} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePanel("cart")}
                  className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#e66a14] px-4 text-xs font-extrabold text-white shadow-[0_5px_14px_rgba(230,106,20,0.22)] transition hover:bg-[#cf5b0c]"
                >
                  <Icon name="cart" size={15} />
                  <span>View cart</span>
                </button>
              </>
            )}
          </div>

          {selectedProduct.price === 99 &&
            bundleOffers.some((bundle) => bundle.productIds.includes(selectedProduct.id)) && (
              <button
                type="button"
                onClick={openBundlesPage}
                className="mt-4 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#ffb889] bg-[#fff5ed] px-4 py-3 text-left text-xs font-bold text-[#03444a]"
              >
                <span className="flex items-center gap-2">
                  <span className="text-[#e66a14]">
                    <Icon name="gift" size={16} />
                  </span>
                  <span>
                    Available in curated bundles with offer pricing
                  </span>
                </span>
                <Icon name="arrow" size={14} />
              </button>
            )}
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="mt-10">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Same category picks</span>
              <h2>Related products</h2>
            </div>
            <button onClick={() => openCategoryPage(selectedProduct.category)}>
              View {selectedProduct.category} <Icon name="arrow" size={14} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {relatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={cart[product.id] || 0}
                onOpen={() => openProductPage(product.id)}
                onUpdate={updateCart}
              />
            ))}
          </div>
        </div>
      )}

      {youMayAlsoLikeProducts.length > 0 && (
        <div className="mt-10">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Handpicked for your basket</span>
              <h2>You may also like</h2>
            </div>
            <button onClick={() => openPricePage(selectedProduct.price)}>
              ₹{selectedProduct.price} Store <Icon name="arrow" size={14} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {youMayAlsoLikeProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={cart[product.id] || 0}
                onOpen={() => openProductPage(product.id)}
                onUpdate={updateCart}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
