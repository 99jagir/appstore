import { useState, type FormEvent } from "react";
import { deleteDoc, doc, setDoc, updateDoc } from "firebase/firestore";
import { capitalizeWords } from "../../../src/lib/textFormatting";
import type { ServiceArea, StoreOrder } from "../../../src/types/store";
import { firebaseDb } from "../lib/firebase";

type Props = { orders: StoreOrder[]; serviceAreas: ServiceArea[] };
type AreaForm = { name: string; pin: string };

const deliveryStages: StoreOrder["deliveryStatus"][] = [
  "pending",
  "packed",
  "out_for_delivery",
  "delivered",
];

function areaId(area: AreaForm) {
  return `${area.pin}-${area.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

export function DeliveryManagement({ orders, serviceAreas }: Props) {
  const [form, setForm] = useState<AreaForm | null>(null);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);
  const [error, setError] = useState("");

  const updateDeliveryStage = async (
    order: StoreOrder,
    deliveryStatus: StoreOrder["deliveryStatus"],
  ) => {
    if (!firebaseDb) return;
    setError("");
    try {
      await updateDoc(doc(firebaseDb, "orders", order.id), {
        deliveryStatus,
        ...(deliveryStatus === "delivered"
          ? { status: "delivered" }
          : deliveryStatus === "out_for_delivery"
            ? { status: "shipped" }
            : deliveryStatus === "packed"
              ? { status: "processing" }
              : { status: "new" }),
      });
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The delivery status could not be updated.",
      );
    }
  };

  const saveArea = async (event: FormEvent) => {
    event.preventDefault();
    if (!firebaseDb || !form) return;
    setError("");
    try {
      const id = editingArea?.id ?? areaId(form);
      await setDoc(doc(firebaseDb, "serviceAreas", id), {
        ...form,
        isActive: editingArea?.isActive !== false,
      });
      setForm(null);
      setEditingArea(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The service area could not be saved.");
    }
  };

  const removeArea = async (area: ServiceArea) => {
    if (!firebaseDb || !area.id || !window.confirm(`Remove delivery coverage for ${area.name}?`))
      return;
    try {
      await deleteDoc(doc(firebaseDb, "serviceAreas", area.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The service area could not be removed.");
    }
  };

  const queued = orders.filter(
    (order) => order.deliveryStatus !== "delivered" && order.status !== "cancelled",
  );

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <DeliveryStat
          label="Awaiting dispatch"
          value={orders.filter((order) => order.deliveryStatus === "pending").length}
        />
        <DeliveryStat
          label="Out for delivery"
          value={orders.filter((order) => order.deliveryStatus === "out_for_delivery").length}
        />
        <DeliveryStat label="Service areas" value={serviceAreas.length} />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Delivery queue</h2>
            <p className="mt-1 text-xs text-slate-500">
              Update delivery progress as orders move through fulfilment.
            </p>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-700">
            {queued.length} open
          </span>
        </div>
        <div className="mt-5 space-y-3">
          {queued.map((order) => (
            <article
              key={order.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 md:flex-row md:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-xs text-slate-800">{order.orderId}</strong>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold capitalize text-slate-500">
                    {order.status}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {capitalizeWords(order.name)} · +91 {order.phone}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {capitalizeWords(order.addressLine)}, {capitalizeWords(order.locality)}{" "}
                  {order.pin}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {order.itemCount} items · ₹{order.total}
                </p>
              </div>
              <label className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Delivery stage
                <select
                  value={order.deliveryStatus}
                  onChange={(event) =>
                    void updateDeliveryStage(
                      order,
                      event.target.value as StoreOrder["deliveryStatus"],
                    )
                  }
                  className="mt-1.5 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold normal-case text-slate-700"
                >
                  {deliveryStages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </label>
            </article>
          ))}
          {!queued.length && (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
              No open deliveries.
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Delivery coverage</h2>
            <p className="mt-1 text-xs text-slate-500">
              Localities and PIN codes offered at checkout.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingArea(null);
              setForm({ name: "", pin: "" });
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"
          >
            + Add area
          </button>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {serviceAreas.map((area) => (
            <div
              key={area.id ?? area.name}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-3"
            >
              <div>
                <strong className="block text-xs text-slate-700">{area.name}</strong>
                <span className="mt-1 block text-[10px] text-slate-400">PIN {area.pin}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingArea(area);
                    setForm({ name: area.name, pin: area.pin });
                  }}
                  className="text-[10px] font-bold text-indigo-600"
                >
                  Edit
                </button>
                <button
                  onClick={() => void removeArea(area)}
                  className="text-[10px] font-bold text-rose-600"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {!serviceAreas.length && (
            <p className="text-xs text-slate-400">No delivery areas configured.</p>
          )}
        </div>
      </section>

      {form && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-3 sm:p-4">
          <form
            onSubmit={saveArea}
            className="admin-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {editingArea ? "Edit delivery area" : "Add delivery area"}
            </h2>
            <label className="mt-5 block text-xs font-semibold text-slate-600">
              Locality
              <input
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              />
            </label>
            <label className="mt-4 block text-xs font-semibold text-slate-600">
              PIN code
              <input
                required
                inputMode="numeric"
                pattern="[0-9]{6}"
                value={form.pin}
                onChange={(event) =>
                  setForm({ ...form, pin: event.target.value.replace(/\D/g, "").slice(0, 6) })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
              />
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white">
                Save area
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function DeliveryStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      <strong className="mt-2 block text-2xl font-bold text-slate-900">{value}</strong>
    </div>
  );
}
