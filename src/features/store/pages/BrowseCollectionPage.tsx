import { Icon } from "../../../components/ui/Icon";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import { BundleCard } from "../components/BundleCard";
import { ProductCard } from "../components/ProductCard";
import { useStorefrontContext } from "../context/StorefrontContext";

export function BrowseCollectionPage() {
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

  if (
    activePage.type !== "price" &&
    activePage.type !== "category" &&
    activePage.type !== "bundles"
  )
    return null;

  return (
    <section className="px-3 pt-4 sm:px-6 sm:pt-6">
      <div className="inner-topbar">
        <button className="back-button" onClick={() => goHome()}>
          <Icon name="back" size={16} />
          <span>Back to main</span>
        </button>

        {activePage.type === "price" && (
          <div className="inner-price-pills" aria-label="Switch price store">
            {([199, 99, 79, 49] as const).map((price) => (
              <button
                key={price}
                onClick={() =>
                  setActivePage({ type: "price", price, category: activePage.category })
                }
                className={activePage.price === price ? "active" : ""}
              >
                ₹{price}
              </button>
            ))}
          </div>
        )}

        {activePage.type === "category" && (
          <button className="inner-switch-btn" onClick={() => setActivePanel("menu")}>
            <Icon name="grid" size={14} />
            <span>Categories</span>
          </button>
        )}

        {activePage.type === "bundles" && (
          <span className="inner-offer-pill">Curated offers</span>
        )}
      </div>

      <div className="inner-hero-card">
        <div>
          <span className="eyebrow">
            {activePage.type === "price"
              ? "Dedicated price store"
              : activePage.type === "category"
                ? "Category store"
                : "Curated bundle offers"}
          </span>
          <h1 className="font-display mt-1 text-2xl text-[#03444a] sm:text-3xl">
            {activePage.type === "price"
              ? `The ₹${activePage.price} Store`
              : activePage.type === "category"
                ? activePage.category
                : storefrontContent.bundleTitle}
          </h1>
          <p className="mt-1 text-xs text-[#52777a]">
            {activePage.type === "price"
              ? `Choose a category on the left to filter ₹${activePage.price} essentials.`
              : activePage.type === "category"
                ? "Filter by price tier or browse the curated bundles from the left menu."
                : `${storefrontContent.bundleTitle}. ${storefrontContent.bundleDescription}`}
          </p>
        </div>
        <label className="inner-search">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              activePage.type === "bundles"
                ? "Search bundles or included items..."
                : "Search in this collection..."
            }
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search">
              <Icon name="close" size={13} />
            </button>
          )}
        </label>
      </div>

      <div className="inner-layout">
        <aside className="inner-sidenav" aria-label="Filter items">
          {activePage.type === "price" && (
            <>
              <button
                onClick={() => setActivePage({ ...activePage, category: "All" })}
                className={`sidenav-item ${activePage.category === "All" ? "active" : ""}`}
              >
                <span className="sidenav-icon bg-[#dff3f4] text-[#03444a]">
                  <Icon name="grid" size={19} />
                </span>
                <span>All Items</span>
              </button>
              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => setActivePage({ ...activePage, category: category.name })}
                  className={`sidenav-item ${activePage.category === category.name ? "active" : ""}`}
                >
                  <span className={`sidenav-icon tone-${category.tone}`}>
                    <CategoryIcon icon={category.icon} size={21} />
                  </span>
                  <span>{category.name}</span>
                </button>
              ))}
            </>
          )}

          {activePage.type === "category" && (
            <>
              {(["All", 199, 99, 79, 49, "Bundles"] as const).map((filterOption) => (
                <button
                  key={String(filterOption)}
                  onClick={() => setActivePage({ ...activePage, filter: filterOption })}
                  className={`sidenav-item ${activePage.filter === filterOption ? "active" : ""}`}
                >
                  <span
                    className={`sidenav-icon ${
                      filterOption === "Bundles"
                        ? "tone-saffron"
                        : filterOption === "All"
                          ? "bg-[#dff3f4] text-[#03444a]"
                          : "bg-[#e7f6f7] text-[#03444a]"
                    }`}
                  >
                    {filterOption === "All" ? (
                      <Icon name="grid" size={18} />
                    ) : filterOption === "Bundles" ? (
                      <Icon name="gift" size={18} />
                    ) : (
                      <b className="font-display text-xs font-extrabold">₹{filterOption}</b>
                    )}
                  </span>
                  <span>
                    {filterOption === "All"
                      ? "All Prices"
                      : filterOption === "Bundles"
                        ? "Bundle Items"
                        : `₹${filterOption} Items`}
                  </span>
                </button>
              ))}
            </>
          )}

          {activePage.type === "bundles" && (
            <>
              <button
                onClick={() => setActivePage({ type: "bundles", category: "All" })}
                className={`sidenav-item ${activePage.category === "All" ? "active" : ""}`}
              >
                <span className="sidenav-icon tone-saffron">
                  <Icon name="gift" size={19} />
                </span>
                <span>All Bundles</span>
              </button>
              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => setActivePage({ type: "bundles", category: category.name })}
                  className={`sidenav-item ${activePage.category === category.name ? "active" : ""}`}
                >
                  <span className={`sidenav-icon tone-${category.tone}`}>
                    <CategoryIcon icon={category.icon} size={21} />
                  </span>
                  <span>{category.name}</span>
                </button>
              ))}
            </>
          )}
        </aside>

        <div className="inner-content">
          {activePage.type === "bundles" ||
          (activePage.type === "category" && activePage.filter === "Bundles") ? (
            <div>
              <div className="inner-content-heading">
                <div>
                  <span>Curated offers</span>
                  <h2>
                    {activePage.type === "category"
                      ? `${activePage.category} Bundles`
                      : activePage.category === "All"
                        ? "All Launch Bundles"
                        : `${activePage.category} Bundles`}
                  </h2>
                </div>
                <small>
                  {visibleBundles.length} {visibleBundles.length === 1 ? "bundle" : "bundles"}
                </small>
              </div>

              {visibleBundles.length ? (
                <>
                  <div className="inner-bundle-grid">
                    {visibleBundles.map((bundle) => (
                      <BundleCard
                        key={bundle.bundleKey}
                        bundle={bundle}
                        quantity={bundleQuantities[bundle.bundleKey] || 0}
                        onOpenProduct={openProductPage}
                        onUpdate={updateBundle}
                      />
                    ))}
                  </div>

                  {activePage.type === "bundles" && bundleIncludedProducts.length > 0 && (
                    <div className="mt-8">
                      <div className="inner-content-heading">
                        <div>
                          <span>Individual ₹99 value</span>
                          <h2>Products in these bundles</h2>
                        </div>
                        <small>{bundleIncludedProducts.length} items</small>
                      </div>
                      <div className="inner-product-grid">
                        {bundleIncludedProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            quantity={cart[product.id] || 0}
                            splitLayout
                            onOpen={() => openProductPage(product.id)}
                            onUpdate={updateCart}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-[22px] border border-dashed border-[#9acdd0] bg-white/70 px-5 py-12 text-center">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#d6eff0] text-[#03444a]">
                    <Icon name="gift" size={24} />
                  </span>
                  <h3 className="font-display mt-4 text-xl">No bundles in this filter</h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#648486]">
                    No curated bundles are available in this category yet.
                  </p>
                  <button
                    onClick={openBundlesPage}
                    className="mt-5 rounded-full bg-[#03444a] px-5 py-2.5 text-xs font-bold text-white"
                  >
                    View all bundles
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="inner-content-heading">
                <div>
                  <span>
                    {browsePage.type === "price"
                      ? `₹${browsePage.price} store`
                      : browsePage.type === "category" && browsePage.filter !== "Bundles"
                        ? browsePage.filter === "All"
                          ? "All price tiers"
                          : `₹${browsePage.filter} tier`
                        : "All price tiers"}
                  </span>
                  <h2>
                    {browsePage.type === "price"
                      ? browsePage.category === "All"
                        ? `All ₹${browsePage.price} Items`
                        : `${browsePage.category} · ₹${browsePage.price}`
                      : browsePage.type === "category"
                        ? browsePage.filter === "All"
                          ? `All ${browsePage.category}`
                          : `${browsePage.category} · ₹${browsePage.filter}`
                        : "All products"}
                  </h2>
                </div>
                <small>
                  {innerProducts.length} {innerProducts.length === 1 ? "item" : "items"}
                </small>
              </div>

              {innerProducts.length ? (
                <div className="inner-product-grid">
                  {innerProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantity={cart[product.id] || 0}
                      splitLayout
                      onOpen={() => openProductPage(product.id)}
                      onUpdate={updateCart}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[22px] border border-dashed border-[#9acdd0] bg-white/70 px-5 py-12 text-center">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#d6eff0] text-[#03444a]">
                    <Icon name="bag" size={24} />
                  </span>
                  <h3 className="font-display mt-4 text-xl">
                    {browsePage.type === "price"
                      ? `₹${browsePage.price} items currently sold out`
                      : browsePage.type === "category" && typeof browsePage.filter === "number"
                        ? `₹${browsePage.filter} items currently sold out`
                        : "No matching items"}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#648486]">
                    {browsePage.type === "price"
                      ? `Currently the ₹${browsePage.price}${browsePage.category !== "All" ? ` ${browsePage.category}` : ""} items are sold out. We will update you soon when stock is available.`
                      : browsePage.type === "category" && typeof browsePage.filter === "number"
                        ? `Currently the ₹${browsePage.filter} ${browsePage.category} items are sold out. We will update you soon when stock is available.`
                        : "Try clearing search or exploring another category."}
                  </p>
                  <button
                    onClick={() => goHome(true)}
                    className="mt-5 rounded-full bg-[#03444a] px-5 py-2.5 text-xs font-bold text-white"
                  >
                    Explore other items or categories
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
