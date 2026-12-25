import { useState } from "react";
import type { Product, StoreCategory, StoreOrder } from "../../../src/types/store";
import { seedDemoStore } from "../lib/seedDemoStore";

type Props = {
  products: Product[];
  orders: StoreOrder[];
  categories: StoreCategory[];
};

export function AnalyticsDashboard({ products, orders, categories }: Props) {
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");
  const nonCancelledOrders = orders.filter((order) => order.status !== "cancelled");
  const grossOrderValue = nonCancelledOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const lowStock = products.filter((product) => (product.stock ?? 0) <= 5);
  const productSales = new Map<number, { sold: number; value: number }>();
  orders
    .filter((order) => order.status !== "cancelled")
    .forEach((order) => {
      order.items?.forEach((item) => {
        const current = productSales.get(item.productId) ?? { sold: 0, value: 0 };
        current.sold += item.quantity;
        current.value += item.quantity * item.unitPrice;
        productSales.set(item.productId, current);
      });
    });
  const topProducts = [...productSales.entries()]
    .map(([id, sales]) => ({ product: products.find((item) => item.id === id), ...sales }))
    .filter((item): item is typeof item & { product: Product } => Boolean(item.product))
    .sort((left, right) => right.sold - left.sold)
    .slice(0, 6);

  const handleSeed = async () => {
    setSeeding(true);
    setError("");
    try {
      await seedDemoStore();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The sample catalog could not be published.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {!products.length && !categories.length && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
          <div>
            <h2 className="font-bold text-indigo-950">Your Firebase catalog is empty</h2>
            <p className="mt-1 text-xs leading-5 text-indigo-800">Publish the included sample catalog to explore the dashboard, or start with your own products.</p>
          </div>
          <button disabled={seeding} onClick={() => void handleSeed()} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
            {seeding ? "Publishing…" : "Publish sample catalog"}
          </button>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Active listings"
          value={products.filter((product) => product.isActive !== false).length}
          sublabel={`${products.length} total products`}
          icon="▦"
          tone="blue"
        />
        <Metric
          label="Orders"
          value={orders.length}
          sublabel={`${orders.filter((order) => order.status === "new").length} need attention`}
          icon="▤"
          tone="teal"
        />
        <Metric
          label="Gross order value"
          value={`₹${grossOrderValue.toLocaleString("en-IN")}`}
          sublabel="Excludes cancelled orders; not payment settlement"
          icon="₹"
          tone="violet"
        />
        <Metric
          label="Low stock"
          value={lowStock.length}
          sublabel="Products with 5 or fewer units"
          icon="!"
          tone="amber"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Best-selling products</h2>
              <p className="mt-1 text-xs text-slate-400">Units from placed orders</p>
            </div>
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[10px] font-bold text-indigo-600">All time</span>
          </div>
          {topProducts.length ? (
            <div className="mt-4 space-y-4">
              {topProducts.map(({ product, sold, value }) => (
                <div key={product.id}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-semibold text-slate-700">{product.name}</span>
                    <span className="shrink-0 font-bold text-slate-800">{sold} sold · ₹{value}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(7, (sold / topProducts[0].sold) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">Product performance will appear after the first order.</div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Catalog health</h2>
          <p className="mt-1 text-xs text-slate-400">Products and stock status</p>
          <div className="mt-5 space-y-4">
            <HealthRow label="Categories" value={categories.length} />
            <HealthRow label="Published products" value={products.filter((product) => product.isActive !== false).length} />
            <HealthRow label="Hidden products" value={products.filter((product) => product.isActive === false).length} />
            <HealthRow label="Out of stock" value={products.filter((product) => (product.stock ?? 0) === 0).length} warning />
            <HealthRow label="Completed deliveries" value={orders.filter((order) => order.deliveryStatus === "delivered").length} />
          </div>
        </section>
      </div>
      <p className="text-[11px] leading-5 text-slate-400">
        Order value and product sales are based on demo checkout records. Connect a real payment provider before treating them as collected revenue.
      </p>
    </div>
  );
}

function Metric({
  label,
  value,
  sublabel,
  icon,
  tone,
}: {
  label: string;
  value: string | number;
  sublabel: string;
  icon: string;
  tone: "blue" | "teal" | "violet" | "amber";
}) {
  const toneStyles = {
    blue: {
      card: "border-[#bad9ec] bg-[#f4f9fd]",
      icon: "bg-[#e5f2fa] text-[#3d6c89]",
      value: "text-[#234d69]",
    },
    teal: {
      card: "border-[#b9e0d6] bg-[#f1faf8]",
      icon: "bg-[#e0f3ee] text-[#28766e]",
      value: "text-[#205e59]",
    },
    violet: {
      card: "border-[#d7c9ed] bg-[#f8f6fc]",
      icon: "bg-[#eee9f8] text-[#6b5b91]",
      value: "text-[#4d426c]",
    },
    amber: {
      card: "border-[#e8d3ad] bg-[#fcf8f0]",
      icon: "bg-[#f7eedc] text-[#9a6b22]",
      value: "text-[#765522]",
    },
  }[tone];

  return (
    <article
      className={`rounded-2xl border p-3 shadow-[0_3px_14px_rgba(15,23,42,0.08)] ring-1 ring-white/80 transition-shadow hover:shadow-[0_6px_18px_rgba(15,23,42,0.12)] sm:p-4 ${toneStyles.card}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${toneStyles.icon}`}>
          {icon}
        </span>
      </div>
      <strong className={`mt-2 block text-xl font-bold tracking-tight ${toneStyles.value}`}>
        {value}
      </strong>
      <span className="mt-0.5 block text-[10px] leading-tight text-slate-500">{sublabel}</span>
    </article>
  );
}

function HealthRow({ label, value, warning = false }: { label: string; value: number; warning?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0">
      <span className="text-xs text-slate-500">{label}</span>
      <strong className={`text-sm ${warning && value > 0 ? "text-rose-600" : "text-slate-800"}`}>{value}</strong>
    </div>
  );
}
