import { useMemo, useState, type FormEvent } from "react";
import { deleteDoc, doc, setDoc, writeBatch } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import type { IconName, Product, StoreCategory } from "../../../src/types/store";
import { firebaseDb, firebaseStorage } from "../lib/firebase";

type Props = {
  products: Product[];
  categories: StoreCategory[];
};

const iconOptions: IconName[] = [
  "leaf",
  "sprout",
  "utensils",
  "gift",
  "flame",
  "book",
  "heart",
  "party",
  "electronics",
  "toys",
];
const toneOptions = ["sage", "organic", "terracotta", "rose", "saffron", "blue", "lilac", "mint"];
const priceOptions: Product["price"][] = [199, 99, 79, 49];

type ProductForm = Omit<Product, "id"> & { id?: number };

function blankProduct(category = ""): ProductForm {
  return {
    name: "",
    detail: "",
    description: "",
    price: 99,
    oldPrice: 139,
    category,
    icon: "leaf",
    tone: "sage",
    badge: "New",
    stock: 20,
    isActive: true,
    imageUrl: "",
    sku: "",
    featured: false,
  };
}

export function ProductManagement({ products, categories }: Props) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");

  const visibleProducts = useMemo(
    () =>
      products.filter((product) => {
        const categoryMatch = activeCategory === "All" || product.category === activeCategory;
        const searchMatch = `${product.name} ${product.sku ?? ""} ${product.category}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        return categoryMatch && searchMatch;
      }),
    [activeCategory, products, search],
  );

  const startAdd = () => {
    setEditing(null);
    setForm(blankProduct(activeCategory === "All" ? (categories[0]?.name ?? "") : activeCategory));
    setError("");
  };

  const startEdit = (product: Product) => {
    setEditing(product);
    setForm({ ...blankProduct(), ...product });
    setError("");
  };

  const closeForm = () => {
    setForm(null);
    setEditing(null);
  };

  const saveProduct = async (event: FormEvent) => {
    event.preventDefault();
    const db = firebaseDb;
    if (!db || !form) return;
    if (!form.category) {
      setError("Create a category before adding products.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const id = editing?.id ?? Date.now();
      await setDoc(doc(db, "products", String(id)), {
        ...form,
        id,
        stock: Math.max(0, Number(form.stock) || 0),
        oldPrice: Math.max(form.price, Number(form.oldPrice) || form.price),
      });
      closeForm();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The product could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const deleteSelected = async () => {
    const db = firebaseDb;
    if (!db || selectedIds.size === 0) return;
    if (!window.confirm(`Delete ${selectedIds.size} selected product(s)?`)) return;
    setSaving(true);
    setError("");
    try {
      const batch = writeBatch(db);
      selectedIds.forEach((id) => batch.delete(doc(db, "products", String(id))));
      await batch.commit();
      setSelectedIds(new Set());
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Selected products could not be deleted.",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleSelected = (id: number) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = visibleProducts.every((product) => next.has(product.id));
      visibleProducts.forEach((product) => {
        if (allSelected) next.delete(product.id);
        else next.add(product.id);
      });
      return next;
    });
  };

  const uploadProductImage = async (file: File) => {
    if (!firebaseStorage || !form) {
      setError("Firebase Storage is not configured.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const imageRef = ref(firebaseStorage, `store/products/${Date.now()}-${safeName}`);
      const uploaded = await uploadBytes(imageRef, file);
      const imageUrl = await getDownloadURL(uploaded.ref);
      setForm((current) => (current ? { ...current, imageUrl } : current));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Product listings</h2>
              <p className="mt-1 text-xs text-slate-500">
                {products.length} total items · changes sync to the storefront
              </p>
            </div>
            <button
              onClick={startAdd}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
            >
              + Add product
            </button>
          </div>
          <div className="flex gap-2 overflow-auto pb-1">
            {["All", ...categories.map((category) => category.name)].map((category) => (
              <button
                key={category}
                onClick={() => {
                  setActiveCategory(category);
                  setSelectedIds(new Set());
                }}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${
                  activeCategory === category
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {category}
                <span className="ml-1.5 opacity-70">
                  {category === "All"
                    ? products.length
                    : products.filter((item) => item.category === category).length}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products or SKU..."
              className="w-full max-w-sm rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
            <div className="flex items-center gap-2">
              <button
                disabled={selectedIds.size !== 1}
                onClick={() => {
                  const selected = products.find((product) => selectedIds.has(product.id));
                  if (selected) startEdit(selected);
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40"
              >
                Edit selected
              </button>
              <button
                disabled={!selectedIds.size || saving}
                onClick={() => void deleteSelected()}
                className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 disabled:opacity-40"
              >
                Delete selected ({selectedIds.size})
              </button>
            </div>
          </div>
          <div className="admin-scrollbar overflow-auto rounded-xl border border-slate-100">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="w-10 p-3">
                    <input
                      type="checkbox"
                      aria-label="Select all visible products"
                      checked={
                        visibleProducts.length > 0 &&
                        visibleProducts.every((product) => selectedIds.has(product.id))
                      }
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/80">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(product.id)}
                        onChange={() => toggleSelected(product.id)}
                        aria-label={`Select ${product.name}`}
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt=""
                            className="size-10 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="grid size-10 place-items-center rounded-lg bg-indigo-50 text-sm text-indigo-600">
                            ✦
                          </span>
                        )}
                        <div>
                          <strong className="block text-xs text-slate-800">{product.name}</strong>
                          <span className="mt-0.5 block text-[10px] text-slate-400">
                            {product.sku || product.detail}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-500">{product.category}</td>
                    <td className="p-3 font-bold text-slate-700">₹{product.price}</td>
                    <td className="p-3">
                      <span
                        className={
                          (product.stock ?? 0) <= 5 ? "font-bold text-rose-600" : "text-slate-600"
                        }
                      >
                        {product.stock ?? 0} units
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          product.isActive === false
                            ? "bg-slate-100 text-slate-500"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {product.isActive === false ? "Hidden" : "Live"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => startEdit(product)}
                        className="font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
                {!visibleProducts.length && (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-sm text-slate-400">
                      No products in this category yet. Add your first product.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 sm:p-4">
          <form
            onSubmit={saveProduct}
            className="admin-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                  {editing ? "Update listing" : "New listing"}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {editing ? editing.name : "Add a product"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-500"
              >
                ×
              </button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                Product name
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Category
                <select
                  required
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id ?? category.name} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Price tier
                <select
                  value={form.price}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      price: Number(event.target.value) as Product["price"],
                      oldPrice: Math.max(form.oldPrice, Number(event.target.value)),
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {priceOptions.map((price) => (
                    <option key={price} value={price}>
                      ₹{price}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Original price
                <input
                  type="number"
                  min={form.price}
                  value={form.oldPrice}
                  onChange={(event) => setForm({ ...form, oldPrice: Number(event.target.value) })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Stock quantity
                <input
                  type="number"
                  min={0}
                  required
                  value={form.stock ?? 0}
                  onChange={(event) => setForm({ ...form, stock: Number(event.target.value) })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Pack size
                <input
                  required
                  value={form.detail}
                  onChange={(event) => setForm({ ...form, detail: event.target.value })}
                  placeholder="e.g. 500 g"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                SKU
                <input
                  value={form.sku ?? ""}
                  onChange={(event) => setForm({ ...form, sku: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Badge
                <input
                  value={form.badge}
                  onChange={(event) => setForm({ ...form, badge: event.target.value })}
                  placeholder="Bestseller"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Display icon
                <select
                  value={form.icon}
                  onChange={(event) => setForm({ ...form, icon: event.target.value as IconName })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {iconOptions.map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Display color
                <select
                  value={form.tone}
                  onChange={(event) => setForm({ ...form, tone: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {toneOptions.map((tone) => (
                    <option key={tone} value={tone}>
                      {tone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                Description
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                Product image URL
                <input
                  value={form.imageUrl ?? ""}
                  onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              {firebaseStorage && (
                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                  Or upload an image
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadProductImage(file);
                      event.target.value = "";
                    }}
                    className="mt-1.5 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-indigo-700"
                  />
                  {uploading && (
                    <span className="mt-1 block text-[10px] text-indigo-600">Uploading image…</span>
                  )}
                </label>
              )}
            </div>
            <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={form.isActive !== false}
                  onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                />
                Publish in storefront
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={form.featured === true}
                  onChange={(event) => setForm({ ...form, featured: event.target.checked })}
                />
                Feature on home page
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                disabled={saving || uploading}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? "Saving…" : editing ? "Save changes" : "Add product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
