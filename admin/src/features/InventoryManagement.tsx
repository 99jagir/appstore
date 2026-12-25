import { useEffect, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import type { Product } from "../../../src/types/store";
import { firebaseDb } from "../lib/firebase";

type Props = { products: Product[] };

export function InventoryManagement({ products }: Props) {
  const [draftStock, setDraftStock] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    setDraftStock((current) => {
      const next = { ...current };
      products.forEach((product) => {
        if (!(product.id in next)) next[product.id] = String(product.stock ?? 0);
      });
      return next;
    });
  }, [products]);

  const saveStock = async (product: Product) => {
    if (!firebaseDb) return;
    const stock = Number(draftStock[product.id]);
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError("Stock must be a whole number greater than or equal to zero.");
      return;
    }
    setError("");
    try {
      await updateDoc(doc(firebaseDb, "products", String(product.id)), {
        stock,
      });
      setSavedId(product.id);
      window.setTimeout(() => setSavedId(null), 1800);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Inventory could not be updated.");
    }
  };

  const zeroStock = products.filter((product) => (product.stock ?? 0) === 0).length;
  const lowStock = products.filter(
    (product) => (product.stock ?? 0) > 0 && (product.stock ?? 0) <= 5,
  ).length;

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <InventoryStat label="Tracked SKUs" value={products.length} />
        <InventoryStat label="Low stock (≤ 5)" value={lowStock} warning={lowStock > 0} />
        <InventoryStat label="Out of stock" value={zeroStock} warning={zeroStock > 0} />
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">Inventory levels</h2>
        <p className="mt-1 text-xs text-slate-500">
          Update quantities; active zero-stock products remain listed as sold out.
        </p>
        <div className="admin-scrollbar mt-5 overflow-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">SKU</th>
                <th className="p-3">Category</th>
                <th className="p-3">Available</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="p-3 font-semibold text-slate-700">{product.name}</td>
                  <td className="p-3 text-slate-400">{product.sku || "—"}</td>
                  <td className="p-3 text-slate-500">{product.category}</td>
                  <td className="p-3">
                    <input
                      type="number"
                      min={0}
                      value={draftStock[product.id] ?? ""}
                      onChange={(event) =>
                        setDraftStock({ ...draftStock, [product.id]: event.target.value })
                      }
                      className="w-24 rounded-lg border border-slate-200 px-2.5 py-2 text-xs"
                    />
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => void saveStock(product)}
                      className="rounded-lg bg-indigo-50 px-3 py-2 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"
                    >
                      {savedId === product.id ? "Saved" : "Update"}
                    </button>
                  </td>
                </tr>
              ))}
              {!products.length && (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-sm text-slate-400">
                    Add products to start tracking stock.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function InventoryStat({
  label,
  value,
  warning = false,
}: {
  label: string;
  value: number;
  warning?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      <strong
        className={`mt-2 block text-2xl font-bold ${warning ? "text-rose-600" : "text-slate-900"}`}
      >
        {value}
      </strong>
    </div>
  );
}
