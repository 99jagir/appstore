import { Icon } from "../../../components/ui/Icon";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import { ProductCard } from "../components/ProductCard";
import { useStorefrontContext } from "../context/StorefrontContext";

export function HomePage() {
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

  return (
    <>
      <section className="px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="relative h-[280px] overflow-hidden rounded-[28px] bg-[#03444a] text-white shadow-[0_18px_48px_rgba(3,68,74,0.2)] sm:h-[360px]">
          {bannerImages.map((image, index) => (
            <img
              key={image.src}
              src={image.src}
              alt={index === activeBanner ? image.alt : ""}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${index === activeBanner ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div
            className={`absolute inset-0 z-10 bg-gradient-to-r to-transparent transition-colors duration-700 ${bannerImages[activeBanner].overlay}`}
          />
          <div className="absolute inset-0 z-20 flex max-w-[86%] flex-col justify-center gap-8 p-6 sm:max-w-[56%] sm:gap-10 sm:p-10">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur-md">
              <Icon name="sparkle" size={13} /> {storefrontContent.heroEyebrow}
            </div>
            <div>
              <h1 className="font-display text-[28px] leading-[1.05] sm:text-5xl">
                <span className="whitespace-pre-line">{storefrontContent.heroTitle}</span>
              </h1>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#d9f4f4] sm:text-sm">
                {storefrontContent.heroSubtitle}
              </p>
            </div>
          </div>
          <div
            className="absolute bottom-8 right-4 z-20 flex items-center gap-1.5 rounded-full border border-white/25 bg-[#03444a]/35 px-2.5 py-2 backdrop-blur-md sm:bottom-6 sm:right-6"
            aria-label="Choose banner"
          >
            {bannerImages.map((image, index) => (
              <button
                key={image.src}
                onClick={() => setActiveBanner(index)}
                className={`h-2 rounded-full transition-all ${index === activeBanner ? "w-6 bg-[#ff924d]" : "w-2 bg-white/70 hover:bg-white"}`}
                aria-label={`Show banner ${index + 1}`}
                aria-current={index === activeBanner ? "true" : undefined}
              />
            ))}
          </div>
        </div>

        <div className="relative z-10 -mt-5 px-3 sm:mx-auto sm:max-w-2xl">
          <label className="flex h-14 items-center gap-3 rounded-2xl border border-[#b9dcde] bg-white px-4 shadow-[0_10px_30px_rgba(3,68,74,0.13)]">
            <span className="text-[#00a8a8]">
              <Icon name="search" size={21} />
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search groceries, organic, gifts, stationery..."
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#789496]"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="grid size-8 place-items-center rounded-full bg-[#e2f3f4] text-[#416c6f]"
                aria-label="Clear search"
              >
                <Icon name="close" size={15} />
              </button>
            )}
          </label>
        </div>
      </section>

      <section className="px-4 pt-7 sm:px-6">
        <div className="price-tabs" aria-label="Choose a price store">
          {(["All", 199, 99, 79, 49] as const).map((price) => (
            <button
              key={price}
              onClick={() => {
                if (price === "All") {
                  document
                    .getElementById("products")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                } else {
                  openPricePage(price);
                }
              }}
              className={price === "All" ? "active" : ""}
            >
              <span>{price === "All" ? "All" : `₹${price}`}</span>
              <small>{price === "All" ? "Mix edit" : "Store"}</small>
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-[10px] font-semibold tracking-wide text-[#5f7f81]">
          Shelf-stable groceries and home essentials only
        </p>
      </section>

      {!query && (
        <section className="px-4 pt-7 sm:px-6">
          <div className="bundle-offer cursor-pointer" onClick={openBundlesPage}>
            <div className="bundle-visual" aria-hidden="true">
              <span>
                <Icon name="utensils" size={20} />
              </span>
              <b>+</b>
              <span>
                <Icon name="book" size={20} />
              </span>
              <b>+</b>
              <span>
                <Icon name="flame" size={20} />
              </span>
            </div>
            <div className="bundle-copy">
              <span className="bundle-kicker">
                <Icon name="sparkle" size={12} /> Launching offer
              </span>
              <h2>{storefrontContent.bundleTitle}</h2>
              <p>{storefrontContent.bundleDescription}</p>
            </div>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                openBundlesPage();
              }}
            >
              Build your bundle <Icon name="arrow" size={15} />
            </button>
          </div>
        </section>
      )}

      {!query && (
        <section id="categories" className="mt-9 scroll-mt-24 px-4 sm:px-6">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Find your favourites</span>
              <h2>Shop by category</h2>
            </div>
            <button onClick={() => setActivePanel("menu")}>
              View all <Icon name="arrow" size={15} />
            </button>
          </div>
          <div className="category-scroll">
            {categories.map((category) => (
              <button
                key={category.name}
                onClick={() => openCategoryPage(category.name)}
                className="category-card"
              >
                <span className={`category-icon tone-${category.tone}`}>
                  <CategoryIcon icon={category.icon} size={30} />
                </span>
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!query && (
        <section className="mx-4 mt-8 overflow-hidden rounded-[24px] border border-[#9ad3da] bg-[#d9f1f3] sm:mx-6">
          <div className="flex items-center justify-between gap-4 p-5 sm:p-7">
            <div>
              <span className="eyebrow">This week only</span>
              <h3 className="font-display mt-1 text-2xl text-[#03444a] sm:text-3xl">
                {storefrontContent.deliveryPromoTitle}
              </h3>
              <p className="mt-1 text-xs text-[#52777a] sm:text-sm">
                {storefrontContent.deliveryPromoDescription}
              </p>
            </div>
            <button
              onClick={() => openCategoryPage("Groceries")}
              className="shrink-0 rounded-full bg-[#e66a14] px-4 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#c9560a]"
            >
              Shop now
            </button>
          </div>
        </section>
      )}

      <section id="products" className="mt-9 scroll-mt-24 px-4 sm:px-6">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              {query ? `${homeProducts.length} matching finds` : "Mixed store highlights"}
            </span>
            <h2>{query ? `Results for “${query}”` : "The value store mix"}</h2>
          </div>
          {!query && (
            <button onClick={() => setActivePanel("menu")}>
              Browse categories <Icon name="arrow" size={14} />
            </button>
          )}
        </div>

        {homeProducts.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {homeProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={cart[product.id] || 0}
                onOpen={() => openProductPage(product.id)}
                onUpdate={updateCart}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-dashed border-[#9acdd0] bg-white/50 px-6 py-14 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#d6eff0] text-[#03444a]">
              <Icon name="search" size={25} />
            </span>
            <h3 className="font-display mt-4 text-2xl">No finds just yet</h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#648486]">
              Try a different word or browse our categories.
            </p>
            <button
              onClick={() => goHome(true)}
              className="mt-5 rounded-full bg-[#03444a] px-5 py-2.5 text-xs font-bold text-white"
            >
              Explore other items or categories
            </button>
          </div>
        )}
      </section>
    </>
  );
}
