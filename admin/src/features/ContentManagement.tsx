import { useState, type FormEvent } from "react";
import { deleteDoc, doc, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import type {
  BundleOffer,
  Product,
  StoreBanner,
  ServiceArea,
  StorefrontContent,
} from "../../../src/types/store";
import { firebaseDb, firebaseStorage } from "../lib/firebase";

type Props = {
  content: StorefrontContent;
  banners: StoreBanner[];
  bundles: BundleOffer[];
  serviceAreas: ServiceArea[];
  products: Product[];
};

type ContentTab = "copy" | "banners" | "bundles";
type BannerForm = Omit<StoreBanner, "id">;
type BundleForm = Omit<BundleOffer, "id">;

const blankBanner: BannerForm = {
  src: "",
  alt: "",
  overlay: "from-[#03444a]/95 via-[#006f73]/76",
  sortOrder: 0,
  isActive: true,
};

export function ContentManagement({ content, banners, bundles, products }: Props) {
  const [activeTab, setActiveTab] = useState<ContentTab>("copy");
  const [contentForm, setContentForm] = useState(content);
  const [bannerForm, setBannerForm] = useState<BannerForm | null>(null);
  const [editingBanner, setEditingBanner] = useState<StoreBanner | null>(null);
  const [bundleForm, setBundleForm] = useState<BundleForm | null>(null);
  const [editingBundle, setEditingBundle] = useState<BundleOffer | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const saveContent = async (event: FormEvent) => {
    event.preventDefault();
    if (!firebaseDb) return;
    setError("");
    setSaved(false);
    const rawWhatsappOrderNumber = contentForm.whatsappOrderNumber.trim();
    if (rawWhatsappOrderNumber && !/^\+?[\d\s().-]+$/.test(rawWhatsappOrderNumber)) {
      setError("Use only digits, a leading +, spaces, parentheses, periods, or hyphens.");
      return;
    }
    const whatsappOrderNumber = rawWhatsappOrderNumber.replace(/\D/g, "");
    if (
      whatsappOrderNumber &&
      (whatsappOrderNumber.length < 8 || whatsappOrderNumber.length > 15)
    ) {
      setError("Enter a WhatsApp number with country code and 8–15 digits.");
      return;
    }
    setSaving(true);
    try {
      const contentToSave = { ...contentForm, whatsappOrderNumber };
      await setDoc(doc(firebaseDb, "settings", "storefront"), contentToSave, { merge: true });
      setContentForm(contentToSave);
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Store content could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const saveBanner = async (event: FormEvent) => {
    event.preventDefault();
    if (!firebaseDb || !bannerForm) return;
    setSaving(true);
    setError("");
    try {
      const id = editingBanner?.id ?? `banner-${Date.now()}`;
      await setDoc(doc(firebaseDb, "banners", id), bannerForm);
      setBannerForm(null);
      setEditingBanner(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Banner could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const removeBanner = async (banner: StoreBanner) => {
    if (!firebaseDb || !banner.id || !window.confirm("Delete this home page banner?")) return;
    try {
      await deleteDoc(doc(firebaseDb, "banners", banner.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Banner could not be deleted.");
    }
  };

  const toggleBanner = async (banner: StoreBanner) => {
    if (!firebaseDb || !banner.id) return;
    try {
      await setDoc(
        doc(firebaseDb, "banners", banner.id),
        { isActive: banner.isActive === false },
        { merge: true },
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Banner status could not be changed.");
    }
  };

  const uploadBannerImage = async (file: File) => {
    if (!firebaseStorage || !bannerForm) {
      setError("Firebase Storage is not configured.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const uploaded = await uploadBytes(
        ref(firebaseStorage, `store/banners/${Date.now()}-${safeName}`),
        file,
      );
      const src = await getDownloadURL(uploaded.ref);
      setBannerForm((current) => (current ? { ...current, src } : current));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Banner image upload failed.");
    } finally {
      setSaving(false);
    }
  };

  const saveBundle = async (event: FormEvent) => {
    event.preventDefault();
    if (!firebaseDb || !bundleForm) return;
    if (!bundleForm.title.trim() || !bundleForm.description?.trim()) {
      setError("Enter a bundle title and description.");
      return;
    }
    if (bundleForm.productIds.length !== 3) {
      setError("Select exactly three products for a launch bundle.");
      return;
    }
    const invalidProduct = bundleForm.productIds.some((id) => {
      const product = products.find((item) => item.id === id);
      return product?.price !== 99 || product.isActive === false;
    });
    if (invalidProduct) {
      setError("Launch bundles can only contain products priced at ₹99.");
      return;
    }
    const price = Number(bundleForm.price);
    const originalPrice = Number(bundleForm.originalPrice);
    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(originalPrice) ||
      originalPrice < price
    ) {
      setError("Enter a valid bundle price and an original price that is at least as high.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const id = editingBundle?.id ?? `bundle-${Date.now()}`;
      await setDoc(doc(firebaseDb, "bundles", id), {
        ...bundleForm,
        title: bundleForm.title.trim(),
        description: bundleForm.description.trim(),
        price,
        originalPrice,
      });
      setBundleForm(null);
      setEditingBundle(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Bundle could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const removeBundle = async (bundle: BundleOffer) => {
    if (!firebaseDb || !bundle.id || !window.confirm(`Delete bundle “${bundle.title}”?`)) return;
    try {
      await deleteDoc(doc(firebaseDb, "bundles", bundle.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Bundle could not be deleted.");
    }
  };

  const tabs: Array<{ id: ContentTab; label: string }> = [
    { id: "copy", label: "Store copy" },
    { id: "banners", label: "Home banners" },
    { id: "bundles", label: "Bundles" },
  ];

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <div className="flex gap-2 overflow-auto rounded-2xl border border-slate-200 bg-white p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold ${activeTab === tab.id ? "bg-indigo-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "copy" && (
        <form
          onSubmit={saveContent}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Storefront copy and pricing rules
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Changes update the live storefront without a code release.
              </p>
            </div>
            {saved && <span className="text-xs font-bold text-emerald-600">Saved to Firebase</span>}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <TextField
              label="Top announcement"
              value={contentForm.announcement}
              onChange={(value) => setContentForm({ ...contentForm, announcement: value })}
            />
            <TextField
              label="Hero eyebrow"
              value={contentForm.heroEyebrow}
              onChange={(value) => setContentForm({ ...contentForm, heroEyebrow: value })}
            />
            <TextArea
              label="Home hero title (new line creates a second line)"
              value={contentForm.heroTitle}
              onChange={(value) => setContentForm({ ...contentForm, heroTitle: value })}
            />
            <TextArea
              label="Home hero description"
              value={contentForm.heroSubtitle}
              onChange={(value) => setContentForm({ ...contentForm, heroSubtitle: value })}
            />
            <TextField
              label="Bundle promotion title"
              value={contentForm.bundleTitle}
              onChange={(value) => setContentForm({ ...contentForm, bundleTitle: value })}
            />
            <TextField
              label="Bundle promotion description"
              value={contentForm.bundleDescription}
              onChange={(value) => setContentForm({ ...contentForm, bundleDescription: value })}
            />
            <TextField
              label="Delivery promotion title"
              value={contentForm.deliveryPromoTitle}
              onChange={(value) => setContentForm({ ...contentForm, deliveryPromoTitle: value })}
            />
            <TextField
              label="Delivery promotion description"
              value={contentForm.deliveryPromoDescription}
              onChange={(value) =>
                setContentForm({ ...contentForm, deliveryPromoDescription: value })
              }
            />
            <TextField
              label="WhatsApp section title"
              value={contentForm.whatsappTitle}
              onChange={(value) => setContentForm({ ...contentForm, whatsappTitle: value })}
            />
            <TextArea
              label="WhatsApp section description"
              value={contentForm.whatsappDescription}
              onChange={(value) => setContentForm({ ...contentForm, whatsappDescription: value })}
            />
            <label className="block text-xs font-semibold text-slate-600">
              Cart order-request WhatsApp number
              <input
                type="tel"
                inputMode="tel"
                value={contentForm.whatsappOrderNumber}
                onChange={(event) =>
                  setContentForm({ ...contentForm, whatsappOrderNumber: event.target.value })
                }
                placeholder="Include country code, e.g. 91 98765 43210"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800"
              />
              <span className="mt-1 block font-normal text-slate-500">
                Use the full international number. It will not be printed in the cart.
              </span>
            </label>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-800">Checkout settings</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <NumberField
                label="Delivery fee (₹)"
                value={contentForm.deliveryFee}
                onChange={(value) => setContentForm({ ...contentForm, deliveryFee: value })}
              />
              <NumberField
                label="Free delivery above (₹)"
                value={contentForm.freeDeliveryThreshold}
                onChange={(value) =>
                  setContentForm({ ...contentForm, freeDeliveryThreshold: value })
                }
              />
              <NumberField
                label="COD minimum order (₹)"
                value={contentForm.codMinimum}
                onChange={(value) => setContentForm({ ...contentForm, codMinimum: value })}
              />
              <NumberField
                label="Bundle price (₹)"
                value={contentForm.bundlePrice}
                onChange={(value) => setContentForm({ ...contentForm, bundlePrice: value })}
              />
              <NumberField
                label="Bundle original price (₹)"
                value={contentForm.bundleOriginalPrice}
                onChange={(value) => setContentForm({ ...contentForm, bundleOriginalPrice: value })}
              />
            </div>
          </div>
          <button
            disabled={saving}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save storefront content"}
          </button>
        </form>
      )}

      {activeTab === "banners" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Home page banners</h2>
              <p className="mt-1 text-xs text-slate-500">
                Paste a hosted image URL, then set its display order.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingBanner(null);
                setBannerForm({ ...blankBanner, sortOrder: banners.length });
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
            >
              + Add banner
            </button>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {banners.map((banner) => (
              <article
                key={banner.id ?? banner.src}
                className="overflow-hidden rounded-xl border border-slate-200"
              >
                <img
                  src={banner.src}
                  alt={banner.alt}
                  className="h-40 w-full bg-slate-100 object-cover"
                />
                <div className="flex items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <strong className="block truncate text-xs text-slate-800">
                      {banner.alt || "Homepage banner"}
                    </strong>
                    <span className="text-[10px] text-slate-400">
                      Order {banner.sortOrder ?? 0} ·{" "}
                      {banner.isActive === false ? "Hidden" : "Live"}
                    </span>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => void toggleBanner(banner)}
                      className="text-[10px] font-bold text-slate-500"
                    >
                      {banner.isActive === false ? "Publish" : "Hide"}
                    </button>
                    <button
                      onClick={() => {
                        setEditingBanner(banner);
                        setBannerForm({ ...blankBanner, ...banner });
                      }}
                      className="text-[10px] font-bold text-indigo-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => void removeBanner(banner)}
                      className="text-[10px] font-bold text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {!banners.length && (
              <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400 md:col-span-2">
                No banners configured.
              </p>
            )}
          </div>
        </section>
      )}

      {activeTab === "bundles" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Curated bundles</h2>
              <p className="mt-1 text-xs text-slate-500">
                Add storefront title, description, three products, and the offer pricing.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingBundle(null);
                setBundleForm({
                  title: "",
                  description: "",
                  productIds: [],
                  price: content.bundlePrice,
                  originalPrice: content.bundleOriginalPrice,
                  isActive: true,
                });
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
            >
              + Add bundle
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {bundles.map((bundle) => (
              <article
                key={bundle.id ?? bundle.title}
                className="rounded-xl border border-slate-200 p-4"
              >
                <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">
                  {bundle.isActive === false ? "Hidden" : "Live bundle"}
                </span>
                <h3 className="mt-1 text-sm font-bold text-slate-800">{bundle.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">{bundle.description}</p>
                <p className="mt-2 text-[10px] leading-5 text-slate-400">
                  {bundle.productIds
                    .map(
                      (id) =>
                        products.find((product) => product.id === id)?.name ?? `Product ${id}`,
                    )
                    .join(" · ")}
                </p>
                <p className="mt-2 text-xs font-bold text-slate-700">
                  ₹{bundle.price ?? content.bundlePrice}{" "}
                  <span className="font-normal text-slate-400 line-through">
                    ₹{bundle.originalPrice ?? content.bundleOriginalPrice}
                  </span>
                </p>
                <div className="mt-4 flex justify-end gap-3 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => {
                      setEditingBundle(bundle);
                      setBundleForm({
                        title: bundle.title,
                        description: bundle.description ?? "",
                        productIds: [...bundle.productIds],
                        price: bundle.price ?? content.bundlePrice,
                        originalPrice: bundle.originalPrice ?? content.bundleOriginalPrice,
                        isActive: bundle.isActive !== false,
                      });
                    }}
                    className="text-xs font-bold text-indigo-600"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => void removeBundle(bundle)}
                    className="text-xs font-bold text-rose-600"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
            {!bundles.length && (
              <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400 sm:col-span-2 xl:col-span-3">
                No bundles configured.
              </p>
            )}
          </div>
        </section>
      )}

      {bannerForm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 sm:p-4">
          <form
            onSubmit={saveBanner}
            className="admin-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {editingBanner ? "Edit banner" : "Add a banner"}
            </h2>
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              Image URL
              <input
                required
                value={bannerForm.src}
                onChange={(event) => setBannerForm({ ...bannerForm, src: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              />
            </label>
            {firebaseStorage && (
              <label className="mt-4 block text-xs font-semibold text-slate-600">
                Or upload image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadBannerImage(file);
                    event.target.value = "";
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
            )}
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              Accessible description
              <input
                required
                value={bannerForm.alt}
                onChange={(event) => setBannerForm({ ...bannerForm, alt: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              />
            </label>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumberField
                label="Display order"
                value={bannerForm.sortOrder ?? 0}
                onChange={(value) => setBannerForm({ ...bannerForm, sortOrder: value })}
              />
              <label className="flex items-center gap-2 self-end pb-3 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={bannerForm.isActive !== false}
                  onChange={(event) =>
                    setBannerForm({ ...bannerForm, isActive: event.target.checked })
                  }
                />
                Publish banner
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBannerForm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                Save banner
              </button>
            </div>
          </form>
        </div>
      )}

      {bundleForm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 sm:p-4">
          <form
            onSubmit={saveBundle}
            className="admin-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {editingBundle ? "Edit bundle" : "Create bundle"}
            </h2>
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              Bundle title
              <input
                required
                value={bundleForm.title}
                onChange={(event) => setBundleForm({ ...bundleForm, title: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              />
            </label>
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              Bundle description
              <textarea
                required
                rows={3}
                value={bundleForm.description ?? ""}
                onChange={(event) =>
                  setBundleForm({ ...bundleForm, description: event.target.value })
                }
                className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"
              />
            </label>
            <p className="mb-2 mt-4 text-xs font-semibold text-slate-600">
              Choose three ₹99 products ({bundleForm.productIds.length}/3)
            </p>
            <div className="max-h-64 space-y-1 overflow-auto rounded-xl border border-slate-100 p-2">
              {products
                .filter((product) => product.price === 99 && product.isActive !== false)
                .map((product) => (
                  <label
                    key={product.id}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={bundleForm.productIds.includes(product.id)}
                      disabled={
                        !bundleForm.productIds.includes(product.id) &&
                        bundleForm.productIds.length >= 3
                      }
                      onChange={(event) =>
                        setBundleForm({
                          ...bundleForm,
                          productIds: event.target.checked
                            ? [...bundleForm.productIds, product.id]
                            : bundleForm.productIds.filter((id) => id !== product.id),
                        })
                      }
                    />
                    <span className="flex-1">{product.name}</span>
                    <span className="text-slate-400">₹{product.price}</span>
                  </label>
                ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumberField
                label="Bundle price (₹)"
                value={bundleForm.price ?? content.bundlePrice}
                onChange={(value) => setBundleForm({ ...bundleForm, price: value })}
              />
              <NumberField
                label="Original price (₹)"
                value={bundleForm.originalPrice ?? content.bundleOriginalPrice}
                onChange={(value) => setBundleForm({ ...bundleForm, originalPrice: value })}
              />
            </div>
            <label className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={bundleForm.isActive !== false}
                onChange={(event) =>
                  setBundleForm({ ...bundleForm, isActive: event.target.checked })
                }
              />
              Publish bundle
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBundleForm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                Save bundle
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs font-semibold text-slate-600">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs font-semibold text-slate-600">
      {label}
      <textarea
        rows={2}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-xs font-semibold text-slate-600">
      {label}
      <input
        type="number"
        min={0}
        value={value}
        onChange={(event) => onChange(Math.max(0, Number(event.target.value)))}
        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800"
      />
    </label>
  );
}
