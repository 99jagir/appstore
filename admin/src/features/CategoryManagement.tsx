import { useState, type FormEvent } from "react";
import { deleteDoc, doc, setDoc, writeBatch } from "firebase/firestore";
import { CategoryIcon, categoryIconPresets } from "../../../src/components/ui/CategoryIcon";
import type { Product, StoreCategory } from "../../../src/types/store";
import { firebaseDb } from "../lib/firebase";

type Props = {
  categories: StoreCategory[];
  products: Product[];
};

const categoryTones = ["sage", "organic", "terracotta", "rose", "saffron", "blue", "lilac", "mint"];

type CategoryForm = Omit<StoreCategory, "id">;

const emptyCategory: CategoryForm = {
  name: "",
  icon: "leaf",
  tone: "sage",
  sortOrder: 0,
  isActive: true,
};

function categoryId(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function CategoryManagement({ categories, products }: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<StoreCategory | null>(null);
  const [form, setForm] = useState<CategoryForm | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const orderedCategories = [...categories].sort(
    (left, right) =>
      (left.sortOrder ?? 0) - (right.sortOrder ?? 0) ||
      left.name.localeCompare(right.name),
  );

  const openNewCategory = () => {
    setEditing(null);
    setForm({ ...emptyCategory, sortOrder: categories.length });
    setError("");
  };

  const saveCategory = async (event: FormEvent) => {
    event.preventDefault();
    const db = firebaseDb;
    if (!db || !form) return;
    const id = editing?.id ?? categoryId(form.name);
    if (!id) {
      setError("Enter a category name.");
      return;
    }
    if (!editing && categories.some((category) => category.id === id)) {
      setError("A category with this name already exists.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await setDoc(doc(db, "categories", id), { ...form, name: form.name.trim() });
      setForm(null);
      setEditing(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The category could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const moveCategory = async (id: string, direction: -1 | 1) => {
    const db = firebaseDb;
    const currentIndex = orderedCategories.findIndex(
      (category) => (category.id ?? categoryId(category.name)) === id,
    );
    const nextIndex = currentIndex + direction;
    if (!db || currentIndex < 0 || nextIndex < 0 || nextIndex >= orderedCategories.length) {
      return;
    }

    const reorderedCategories = [...orderedCategories];
    [reorderedCategories[currentIndex], reorderedCategories[nextIndex]] = [
      reorderedCategories[nextIndex],
      reorderedCategories[currentIndex],
    ];

    setSaving(true);
    setError("");
    try {
      const batch = writeBatch(db);
      reorderedCategories.forEach((category, sortOrder) => {
        const categoryDocId = category.id ?? categoryId(category.name);
        batch.set(doc(db, "categories", categoryDocId), { sortOrder }, { merge: true });
      });
      await batch.commit();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The category order could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const removeCategory = async (category: StoreCategory) => {
    const db = firebaseDb;
    if (!db || !category.id) return;
    const linkedProducts = products.filter((product) => product.category === category.name);
    if (linkedProducts.length > 0) {
      setError(
        `“${category.name}” is used by ${linkedProducts.length} product(s). Move or delete those products before removing this category.`,
      );
      return;
    }
    if (!window.confirm(`Delete category “${category.name}”?`)) return;
    try {
      await deleteDoc(doc(db, "categories", category.id));
      setSelectedIds((current) => {
        const next = new Set(current);
        next.delete(category.id!);
        return next;
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The category could not be deleted.");
    }
  };

  const removeSelected = async () => {
    const db = firebaseDb;
    const selected = categories.filter((category) => category.id && selectedIds.has(category.id));
    const inUse = selected.filter((category) =>
      products.some((product) => product.category === category.name),
    );
    if (inUse.length) {
      setError(
        `Remove products from ${inUse.map((category) => category.name).join(", ")} before deleting these categories.`,
      );
      return;
    }
    if (
      !db ||
      !selected.length ||
      !window.confirm(`Delete ${selected.length} selected categories?`)
    )
      return;
    setSaving(true);
    setError("");
    try {
      await Promise.all(selected.map((category) => deleteDoc(doc(db, "categories", category.id!))));
      setSelectedIds(new Set());
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Selected categories could not be deleted.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Shop categories</h2>
            <p className="mt-1 text-xs text-slate-500">
              Use the arrows to reorder categories; updates appear on the storefront
              automatically.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              disabled={!selectedIds.size || saving}
              onClick={() => void removeSelected()}
              className="rounded-xl border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-600 disabled:opacity-40"
            >
              Delete selected ({selectedIds.size})
            </button>
            <button
              onClick={openNewCategory}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
            >
              + Add category
            </button>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {orderedCategories.map((category, index) => {
            const id = category.id ?? categoryId(category.name);
            const productCount = products.filter(
              (product) => product.category === category.name,
            ).length;
            return (
              <article
                key={id}
                className="rounded-2xl border border-slate-200 p-4 transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(id)}
                    onChange={() =>
                      setSelectedIds((current) => {
                        const next = new Set(current);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      })
                    }
                    aria-label={`Select ${category.name}`}
                    className="mt-1"
                  />
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-slate-100"
                  >
                    <CategoryIcon icon={category.icon} size={27} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-sm font-bold text-slate-800">
                      {category.name}
                    </strong>
                    <span className="mt-1 block text-[11px] text-slate-400">
                      {productCount} products · {category.tone}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-[9px] font-bold ${category.isActive === false ? "bg-slate-100 text-slate-500" : "bg-emerald-50 text-emerald-700"}`}
                  >
                    {category.isActive === false ? "Hidden" : "Live"}
                  </span>
                </div>
                <div className="mt-4 flex justify-end gap-3 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => void moveCategory(id, -1)}
                    disabled={saving || index === 0}
                    aria-label={`Move ${category.name} up`}
                    title="Move up"
                    className="grid size-8 place-items-center rounded-lg border border-slate-200 text-sm font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveCategory(id, 1)}
                    disabled={saving || index === orderedCategories.length - 1}
                    aria-label={`Move ${category.name} down`}
                    title="Move down"
                    className="grid size-8 place-items-center rounded-lg border border-slate-200 text-sm font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(category);
                      setForm({ ...emptyCategory, ...category });
                      setError("");
                    }}
                    className="text-xs font-bold text-indigo-600"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeCategory(category)}
                    className="text-xs font-bold text-rose-600"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
          {!categories.length && (
            <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400 sm:col-span-2 xl:col-span-3">
              No categories have been created yet.
            </p>
          )}
        </div>
      </section>

      {form && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 sm:p-4">
          <form
            onSubmit={saveCategory}
            className="admin-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600">
                  {editing ? "Update category" : "New category"}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {editing?.name ?? "Add a category"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-500"
              >
                ×
              </button>
            </div>
            <label className="mt-5 block text-xs font-semibold text-slate-600">
              Category name
              <input
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              />
            </label>
            <fieldset className="mt-4">
              <legend className="text-xs font-semibold text-slate-600">3D category icon</legend>
              <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {categoryIconPresets.map(({ icon, label }) => (
                  <button
                    key={icon}
                    type="button"
                    aria-pressed={form.icon === icon}
                    onClick={() => setForm({ ...form, icon })}
                    className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 text-center transition ${
                      form.icon === icon
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-white to-slate-100 shadow-[0_3px_8px_rgba(15,23,42,0.12)]">
                      <CategoryIcon icon={icon} size={25} />
                    </span>
                    <span className="text-[9px] font-semibold leading-tight">{label}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-600">
                Color theme
                <select
                  value={form.tone}
                  onChange={(event) => setForm({ ...form, tone: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {categoryTones.map((tone) => (
                    <option key={tone}>{tone}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Sort order
                <input
                  type="number"
                  value={form.sortOrder ?? 0}
                  onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 self-end pb-3 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={form.isActive !== false}
                  onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                />
                Show in storefront
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save category"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
