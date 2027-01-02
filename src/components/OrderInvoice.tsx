import { Timestamp } from "firebase/firestore";

export type OrderInvoiceDetails = {
  id?: string;
  orderId: string;
  createdAt: unknown;
  name: string;
  email: string;
  phone: string;
  address: string;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  items: Array<{ name: string; quantity: number; unitPrice?: number }>;
  savings?: number;
  total: number;
};

function formatInvoiceDate(value: unknown) {
  const date =
    value instanceof Timestamp
      ? value.toDate()
      : value instanceof Date
        ? value
        : null;
  return date
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date)
    : "Date unavailable";
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatLabel(value: string) {
  const normalized = value === "complete" ? "delivered" : value;
  return normalized.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function paymentLabel(method: string) {
  if (method === "upi_now") return "UPI now";
  if (method === "upi_qr") return "UPI QR";
  if (method === "cod") return "Cash on delivery";
  return formatLabel(method);
}

export function OrderInvoice({ details }: { details: OrderInvoiceDetails }) {
  const hasItemPrices = details.items.every(
    (item) => typeof item.unitPrice === "number" && Number.isFinite(item.unitPrice),
  );
  const itemTotal = hasItemPrices
    ? details.items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.quantity, 0)
    : 0;
  const savings = Number.isFinite(details.savings) ? Math.max(0, details.savings ?? 0) : 0;
  const deliveryFee = hasItemPrices ? Math.max(0, details.total - itemTotal) : 0;

  return (
    <section
      id={details.id ?? `invoice-${details.orderId}`}
      aria-label={`Invoice for order ${details.orderId}`}
      className="rounded-xl border border-[#dce9e9] bg-[#fbfefe] p-4 text-[#163f43] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2eeee] pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#668789]">
            99 Jagir · Invoice
          </p>
          <h3 className="mt-1 text-base font-extrabold text-[#03444a]">{details.orderId}</h3>
        </div>
        <div className="text-right text-[11px] text-[#668789]">
          <p>Order date</p>
          <p className="mt-0.5 font-semibold text-[#163f43]">{formatInvoiceDate(details.createdAt)}</p>
        </div>
      </div>

      <div className="grid gap-3 border-b border-[#e2eeee] py-3 text-[11px] sm:grid-cols-2">
        <div>
          <p className="font-bold text-[#03444a]">Customer</p>
          <p className="mt-1">{details.name || "Customer"}</p>
          <p className="text-[#668789]">{details.email}</p>
          <p className="text-[#668789]">{details.phone ? `+91 ${details.phone}` : ""}</p>
        </div>
        <div>
          <p className="font-bold text-[#03444a]">Delivery address</p>
          <p className="mt-1 break-words">{details.address || "Address unavailable"}</p>
        </div>
      </div>

      <div className="mt-3 space-y-2 sm:hidden">
        {details.items.map((item, index) => (
          <div
            key={`${item.name}-${index}`}
            className="rounded-lg border border-[#e2eeee] px-3 py-2.5 text-[11px]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 break-words font-semibold">{item.name}</p>
              <span className="shrink-0 rounded-full bg-[#eff9f9] px-2 py-1 text-[10px] font-semibold">
                Qty {item.quantity}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-[#668789]">
              <span>
                Unit price:{" "}
                {typeof item.unitPrice === "number"
                  ? formatCurrency(item.unitPrice)
                  : "—"}
              </span>
              <span className="font-semibold text-[#163f43]">
                Amount:{" "}
                {typeof item.unitPrice === "number"
                  ? formatCurrency(item.unitPrice * item.quantity)
                  : "—"}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto sm:block">
        <table className="mt-3 w-full min-w-[380px] text-left text-[11px]">
          <thead className="border-b border-[#e2eeee] text-[9px] uppercase tracking-wide text-[#789496]">
            <tr>
              <th className="pb-2 pr-2">Item</th>
              <th className="pb-2 px-2 text-right">Qty</th>
              <th className="pb-2 px-2 text-right">Unit price</th>
              <th className="pb-2 pl-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf3f3]">
            {details.items.map((item, index) => (
              <tr key={`${item.name}-${index}`}>
                <td className="py-2 pr-2 font-semibold">{item.name}</td>
                <td className="py-2 px-2 text-right">{item.quantity}</td>
                <td className="py-2 px-2 text-right">
                  {typeof item.unitPrice === "number" ? formatCurrency(item.unitPrice) : "—"}
                </td>
                <td className="py-2 pl-2 text-right font-semibold">
                  {typeof item.unitPrice === "number"
                    ? formatCurrency(item.unitPrice * item.quantity)
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap justify-between gap-3 border-t border-[#e2eeee] pt-3">
        <div className="space-y-1 text-[10px] text-[#668789]">
          <p>
            Payment: <strong className="text-[#163f43]">{paymentLabel(details.paymentMethod)}</strong>
            {" · "}
            <strong className="text-[#163f43]">{formatLabel(details.paymentStatus)}</strong>
          </p>
          <p>
            Status: <strong className="text-[#163f43]">{formatLabel(details.status)}</strong>
          </p>
        </div>
        <div className="w-full max-w-52 space-y-1 text-[11px]">
          {hasItemPrices && (
            <>
              <div className="flex justify-between gap-4 text-[#668789]">
                <span>Subtotal</span>
                <span>{formatCurrency(itemTotal + savings)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between gap-4 text-[#008477]">
                  <span>Savings</span>
                  <span>−{formatCurrency(savings)}</span>
                </div>
              )}
              {deliveryFee > 0 && (
                <div className="flex justify-between gap-4 text-[#668789]">
                  <span>Delivery</span>
                  <span>{formatCurrency(deliveryFee)}</span>
                </div>
              )}
            </>
          )}
          <div className="flex justify-between gap-4 border-t border-[#e2eeee] pt-2 font-extrabold text-[#03444a]">
            <span>Total</span>
            <span>{formatCurrency(details.total)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
