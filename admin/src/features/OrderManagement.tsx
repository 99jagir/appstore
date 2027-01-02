import { Fragment, useEffect, useMemo, useState } from "react";
import { collection, doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { Timestamp } from "firebase/firestore";
import { OrderInvoice } from "../../../src/components/OrderInvoice";
import { capitalizeWords } from "../../../src/lib/textFormatting";
import type { StoreOrder } from "../../../src/types/store";
import { firebaseDb } from "../lib/firebase";

type Props = {
  orders: StoreOrder[];
  highlightOrderId: string | null;
  highlightToken: number;
};

const orderStatuses: StoreOrder["status"][] = ["new", "processing", "shipped", "delivered", "cancelled"];

function normalizedStatus(status: StoreOrder["status"]): StoreOrder["status"] {
  return status === "complete" ? "delivered" : status;
}

function statusLabel(status: StoreOrder["status"]) {
  return normalizedStatus(status).replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function createdLabel(value: unknown) {
  if (value instanceof Timestamp) return value.toDate().toLocaleString();
  return "Just placed";
}

function statusStyle(status: StoreOrder["status"]) {
  status = normalizedStatus(status);
  if (status === "new") return "bg-amber-50 text-amber-700 border-amber-200";
  if (status === "processing") return "bg-blue-50 text-blue-700 border-blue-200";
  if (status === "shipped") return "bg-violet-50 text-violet-700 border-violet-200";
  if (status === "delivered") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
}

function paymentLabel(method: StoreOrder["paymentMethod"]) {
  return method === "upi_now" ? "UPI now" : method === "upi_qr" ? "UPI QR" : "Cash on delivery";
}

export function OrderManagement({
  orders,
  highlightOrderId,
  highlightToken,
}: Props) {
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | StoreOrder["status"]>("all");
  const sortedOrders = useMemo(() => {
    const search = query.trim().toLowerCase().replace(/\s+/g, " ");
    return [...orders]
      .filter((order) => statusFilter === "all" || normalizedStatus(order.status) === statusFilter)
      .filter((order) => {
        if (!search) return true;
        return [
          order.orderId,
          order.name,
          order.phone,
          order.email,
          order.locality,
          order.pin,
          ...order.items.map((item) => item.name),
        ].some((value) => value.toLowerCase().includes(search));
      })
      .sort((left, right) => {
        const leftDate = left.createdAt instanceof Timestamp ? left.createdAt.toMillis() : 0;
        const rightDate = right.createdAt instanceof Timestamp ? right.createdAt.toMillis() : 0;
        return rightDate - leftDate;
      });
  }, [orders, query, statusFilter]);

  useEffect(() => {
    if (!highlightOrderId) return;
    setQuery("");
    setStatusFilter("all");
    setExpandedInvoiceId(null);
  }, [highlightOrderId, highlightToken]);

  useEffect(() => {
    if (!highlightOrderId || !sortedOrders.some((order) => order.id === highlightOrderId)) {
      return;
    }
    document
      .getElementById(`admin-order-${encodeURIComponent(highlightOrderId)}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightOrderId, highlightToken, sortedOrders]);

  const changeStatus = async (order: StoreOrder, status: StoreOrder["status"]) => {
    if (!firebaseDb) return;
    setError("");
    try {
      const orderRef = doc(firebaseDb, "orders", order.id);
      const notificationRef = doc(collection(firebaseDb, "customerNotifications"));
      await runTransaction(firebaseDb, async (transaction) => {
        const orderSnapshot = await transaction.get(orderRef);
        if (!orderSnapshot.exists()) throw new Error("This order no longer exists.");
        const currentOrder = orderSnapshot.data();
        const previousStatus =
          currentOrder.status === "complete" ? "delivered" : currentOrder.status;
        const deliveryStatus =
          status === "delivered"
            ? "delivered"
            : status === "shipped"
              ? "out_for_delivery"
              : status === "processing"
                ? "packed"
                : status === "new"
                  ? "pending"
                  : currentOrder.deliveryStatus;
        transaction.update(orderRef, { status, deliveryStatus });
        if (
          status === "cancelled" &&
          previousStatus !== "cancelled" &&
          typeof currentOrder.customerId === "string"
        ) {
          transaction.set(notificationRef, {
            customerId: currentOrder.customerId,
            type: "order_cancelled",
            orderId: order.id,
            message: `Your order ${currentOrder.orderId} has been cancelled due to a technical issue. Please contact our support team for assistance.`,
            createdAt: serverTimestamp(),
            read: false,
          });
        }
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The order status could not be updated.");
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2.5 border-b border-slate-100 pb-3">
        <div className="mr-1 min-w-[190px]">
          <h2 className="text-base font-bold text-slate-900">Order management</h2>
          <p className="mt-0.5 hidden text-[10px] text-slate-500 sm:block">
            Live storefront orders
          </p>
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search order, customer, phone or item"
          className="h-9 min-w-[220px] flex-1 rounded-lg border border-slate-200 px-3 text-xs text-slate-800"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as "all" | StoreOrder["status"])}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
        >
          <option value="all">All statuses</option>
          {orderStatuses.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>
        <span className="rounded-full bg-amber-50 px-2.5 py-1.5 text-[9px] font-bold text-amber-700">
          {orders.filter((order) => normalizedStatus(order.status) === "new").length} new
        </span>
        <span className="rounded-full bg-indigo-50 px-2.5 py-1.5 text-[9px] font-bold text-indigo-700">
          {orders.length} total
        </span>
      </div>
      <div
        className="admin-scrollbar overflow-x-auto rounded-lg"
        role="region"
        aria-label="Scrollable orders table"
        tabIndex={0}
      >
        <table className="w-full min-w-[980px] table-fixed text-left text-[11px]">
          <colgroup>
            <col className="w-[10%]" />
            <col className="w-[15%]" />
            <col className="w-[20%]" />
            <col className="w-[18%]" />
            <col className="w-[7%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
            <col className="w-[10%]" />
          </colgroup>
          <thead className="border-y border-slate-100 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
            <tr>
              <th className="p-2">Order</th>
              <th className="p-2">Customer</th>
              <th className="p-2">Address</th>
              <th className="p-2">Items</th>
              <th className="p-2">Total</th>
              <th className="p-2">Payment</th>
              <th className="p-2">Status</th>
              <th className="p-2">Placed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedOrders.map((order) => (
              <Fragment key={order.id}>
              <tr
                id={`admin-order-${encodeURIComponent(order.id)}`}
                className={`border-b border-slate-100 align-top transition-colors duration-500 ${
                  highlightOrderId === order.id
                    ? "bg-amber-100 ring-2 ring-inset ring-amber-300"
                    : "hover:bg-slate-50/60"
                }`}
              >
                <td className="p-2">
                  <strong className="text-[12px] text-slate-800">{order.orderId}</strong>
                  <span
                    className={`mt-1.5 block w-fit rounded-full border px-2 py-0.5 text-[9px] font-bold capitalize ${statusStyle(order.status)}`}
                  >
                    {statusLabel(order.status)}
                  </span>
                  <span className="mt-1 block text-[9px] capitalize text-slate-400">
                    {order.deliveryStatus.replace(/_/g, " ")}
                  </span>
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      aria-expanded={expandedInvoiceId === order.id}
                      aria-controls={`admin-invoice-${order.id}`}
                      onClick={() =>
                        setExpandedInvoiceId((current) =>
                          current === order.id ? null : order.id,
                        )
                      }
                      className="inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full border border-slate-200 px-2 text-[9px] font-bold leading-none text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {expandedInvoiceId === order.id ? "Hide invoice" : "View invoice"}
                    </button>
                  </div>
                </td>
                <td className="p-2">
                  <strong className="block text-[12px] text-slate-700">
                    {capitalizeWords(order.name)}
                  </strong>
                  <span className="mt-1 block break-all text-[10px] text-slate-500">
                    +91 {order.phone} · {order.email}
                  </span>
                </td>
                <td className="p-2">
                  <span className="block break-words text-[10px] leading-4 text-slate-600">
                    {order.addressLine
                      ? capitalizeWords(order.addressLine)
                      : `${capitalizeWords(order.locality)}, ${order.pin}`}
                  </span>
                  <span className="mt-1 block text-[9px] font-semibold text-slate-400">
                    {capitalizeWords(order.locality)} · PIN {order.pin}
                  </span>
                </td>
                <td className="p-2">
                  <strong className="text-slate-700">{order.itemCount} items</strong>
                  <span className="mt-1 block break-words text-[10px] leading-4 text-slate-500">
                    {order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}
                  </span>
                </td>
                <td className="whitespace-nowrap p-2 font-bold text-slate-800">₹{order.total}</td>
                <td className="p-2">
                  <span className="block font-semibold text-slate-600">
                    {paymentLabel(order.paymentMethod)}
                  </span>
                  <span className="mt-1 block text-[10px] capitalize text-slate-400">
                    {order.paymentStatus}
                  </span>
                </td>
                <td className="p-2">
                  <select
                    value={normalizedStatus(order.status)}
                    onChange={(event) =>
                      void changeStatus(order, event.target.value as StoreOrder["status"])
                    }
                    className="min-w-0 w-full rounded-lg border border-slate-200 bg-white px-1 py-1.5 text-[9px] font-bold capitalize text-slate-700"
                  >
                    {orderStatuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabel(status)}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="break-words p-2 text-[10px] text-slate-400">
                  {createdLabel(order.createdAt)}
                </td>
              </tr>
              {expandedInvoiceId === order.id && (
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  <td colSpan={8} className="p-3 sm:p-4">
                    <OrderInvoice
                      details={{
                        id: `admin-invoice-${order.id}`,
                        orderId: order.orderId,
                        createdAt: order.createdAt,
                        name: order.name,
                        email: order.email,
                        phone: order.phone,
                        address: order.addressLine || `${order.locality}, ${order.pin}`,
                        paymentMethod: order.paymentMethod,
                        paymentStatus: order.paymentStatus,
                        status: order.status,
                        items: order.items,
                        savings: order.savings,
                        total: order.total,
                      }}
                    />
                  </td>
                </tr>
              )}
              </Fragment>
            ))}
            {!sortedOrders.length && (
              <tr>
                <td colSpan={8} className="p-12 text-center text-sm text-slate-400">
                  {orders.length
                    ? "No orders match the current filters."
                    : "No orders yet. Storefront orders will appear here."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
