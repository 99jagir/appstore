import { useEffect, useMemo, useRef, useState } from "react";
import { Timestamp } from "firebase/firestore";
import { capitalizeWords } from "../../../src/lib/textFormatting";
import type { CustomerSavedAddress, StoreCustomer, StoreOrder } from "../../../src/types/store";

type Props = {
  customers: StoreCustomer[];
  addresses: CustomerSavedAddress[];
  orders: StoreOrder[];
  onDeleteCustomer: (uid: string) => Promise<void>;
  highlightCustomerId: string | null;
  highlightToken: number;
};

function createdLabel(value: unknown) {
  if (value instanceof Timestamp) return value.toDate().toLocaleString();
  return "Date unavailable";
}

export function CustomerManagement({
  customers,
  addresses,
  orders,
  onDeleteCustomer,
  highlightCustomerId,
  highlightToken,
}: Props) {
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const processedHighlightTokenRef = useRef(0);
  const [expandedSection, setExpandedSection] = useState<{
    customerId: string;
    section: "addresses" | "orders";
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoreCustomer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const visibleCustomers = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return [...customers]
      .filter(
        (customer) =>
          !searchTerm ||
          `${customer.name} ${customer.email} ${customer.phone} ${customer.locality}`
            .toLowerCase()
            .includes(searchTerm),
      )
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [customers, query]);
  const pageCount = Math.max(1, Math.ceil(visibleCustomers.length / pageSize));
  const activePage = Math.min(currentPage, pageCount);
  const firstVisibleIndex = (activePage - 1) * pageSize;
  const pageCustomers = visibleCustomers.slice(firstVisibleIndex, firstVisibleIndex + pageSize);

  useEffect(() => {
    if (!highlightCustomerId) return;
    if (processedHighlightTokenRef.current === highlightToken) return;
    const sortedCustomers = [...customers].sort((left, right) =>
      left.name.localeCompare(right.name),
    );
    const targetIndex = sortedCustomers.findIndex(
      (customer) => customer.id === highlightCustomerId,
    );
    if (targetIndex < 0) return;

    processedHighlightTokenRef.current = highlightToken;
    setQuery("");
    setCurrentPage(Math.floor(targetIndex / pageSize) + 1);
  }, [customers, highlightCustomerId, highlightToken, pageSize]);

  useEffect(() => {
    if (!highlightCustomerId) return;
    document
      .getElementById(`admin-customer-${encodeURIComponent(highlightCustomerId)}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activePage, currentPage, customers, highlightCustomerId, highlightToken, query]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await onDeleteCustomer(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "The customer could not be deleted.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-lg font-bold text-slate-900">Customer accounts</h2>
          <p className="text-xs text-slate-500">
            Verified customer profiles and the orders associated with each account.
          </p>
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold text-indigo-700">
          {customers.length} customers
        </span>
      </div>

      <div className="mb-3 flex items-center gap-3">
        <label
          htmlFor="customer-search"
          className="shrink-0 whitespace-nowrap text-xs font-semibold text-slate-600"
        >
          Search customers
        </label>
        <input
          id="customer-search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Name, email, phone or locality"
          className="h-9 min-w-0 w-full max-w-sm flex-1 rounded-lg border border-slate-200 px-3 text-xs font-normal text-slate-800"
        />
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {pageCustomers.map((customer) => {
          const customerOrders = orders
            .filter((order) => order.customerId === customer.id)
            .sort((left, right) => {
              const leftDate = left.createdAt instanceof Timestamp ? left.createdAt.toMillis() : 0;
              const rightDate =
                right.createdAt instanceof Timestamp ? right.createdAt.toMillis() : 0;
              return rightDate - leftDate;
            });
          const seenAddresses = new Set<string>();
          const customerAddresses = [
            {
              id: `${customer.id}-profile`,
              locality: customer.locality,
              pin: customer.pin,
              houseNo: customer.houseNo,
              street: customer.street,
              landmark: customer.landmark,
              addressLine: customer.addressLine,
              isProfileAddress: true,
            },
            ...addresses
              .filter((address) => address.customerId === customer.id)
              .map((address) => ({ ...address, isProfileAddress: false })),
          ].filter((address) => {
            const key = [
              address.locality,
              address.pin,
              address.houseNo,
              address.street,
              address.landmark,
            ].join("|");
            if (seenAddresses.has(key)) return false;
            seenAddresses.add(key);
            return true;
          });
          const addressesExpanded =
            expandedSection?.customerId === customer.id && expandedSection.section === "addresses";
          const ordersExpanded =
            expandedSection?.customerId === customer.id && expandedSection.section === "orders";

          return (
            <article
              key={customer.id}
              id={`admin-customer-${encodeURIComponent(customer.id)}`}
              className={`scroll-mt-6 rounded-lg px-3 py-3 transition-colors duration-500 sm:px-4 ${
                highlightCustomerId === customer.id
                  ? "bg-amber-100 ring-2 ring-inset ring-amber-300"
                  : "hover:bg-slate-50/70"
              }`}
            >
              <div className="grid gap-3 md:grid-cols-[minmax(180px,1fr)_minmax(220px,1.4fr)] md:items-center">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-slate-800">
                    {capitalizeWords(customer.name)}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{customer.email}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-slate-600">
                    +91 {customer.phone} · {capitalizeWords(customer.locality)}, {customer.pin}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-slate-400">
                    {capitalizeWords(customer.addressLine)}
                  </p>
                </div>
              </div>

              <div className="mt-2 flex min-w-0 flex-nowrap items-center justify-between gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError("");
                    setDeleteTarget(customer);
                  }}
                  disabled={isDeleting}
                  aria-label={`Delete ${capitalizeWords(customer.name)}`}
                  title={`Delete ${capitalizeWords(customer.name)}`}
                  className="grid size-7 shrink-0 place-items-center rounded-lg border border-rose-200 text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                    <path d="M10 11v5M14 11v5" />
                  </svg>
                </button>
                <span
                  aria-label="Email verified"
                  title="Email verified"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-1.5 py-1 text-[8px] font-bold text-emerald-700 sm:px-2 sm:text-[9px]"
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                  <span>
                    <span className="hidden min-[400px]:inline">Email </span>
                    verified
                  </span>
                </span>
                <button
                  type="button"
                  aria-expanded={addressesExpanded}
                  aria-controls={`customer-addresses-${customer.id}`}
                  aria-label={`${customerAddresses.length} ${
                    customerAddresses.length === 1 ? "address" : "addresses"
                  }`}
                  onClick={() =>
                    setExpandedSection((current) =>
                      current?.customerId === customer.id && current.section === "addresses"
                        ? null
                        : { customerId: customer.id, section: "addresses" },
                    )
                  }
                  className={`inline-flex h-7 min-w-0 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-1.5 text-[9px] font-semibold transition sm:gap-1.5 sm:px-2.5 sm:text-[10px] ${
                    addressesExpanded
                      ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50"
                  }`}
                >
                  <span className="min-[400px]:hidden">{customerAddresses.length} addr</span>
                  <span className="hidden min-[400px]:inline">
                    {customerAddresses.length}{" "}
                    {customerAddresses.length === 1 ? "address" : "addresses"}
                  </span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform ${
                      addressesExpanded
                        ? "rotate-180"
                        : ""
                    }`}
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-expanded={ordersExpanded}
                  aria-controls={`customer-orders-${customer.id}`}
                  aria-label={`${customerOrders.length} ${
                    customerOrders.length === 1 ? "order" : "orders"
                  }`}
                  onClick={() =>
                    setExpandedSection((current) =>
                      current?.customerId === customer.id && current.section === "orders"
                        ? null
                        : { customerId: customer.id, section: "orders" },
                    )
                  }
                  className={`inline-flex h-7 min-w-0 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-1.5 text-[9px] font-semibold transition sm:gap-1.5 sm:px-2.5 sm:text-[10px] ${
                    ordersExpanded
                      ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50"
                  }`}
                >
                  {customerOrders.length}{" "}
                  {customerOrders.length === 1 ? "order" : "orders"}
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform ${
                      ordersExpanded
                        ? "rotate-180"
                        : ""
                    }`}
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </div>

              {expandedSection?.customerId === customer.id && (
                <div
                  id={
                    expandedSection.section === "addresses"
                      ? `customer-addresses-${customer.id}`
                      : `customer-orders-${customer.id}`
                  }
                  className="mt-3 space-y-2"
                >
                  {expandedSection.section === "addresses" ? (
                    customerAddresses.map((address) => (
                      <div key={address.id} className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-slate-700">
                            {address.pin}, {capitalizeWords(address.locality)}
                          </strong>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {address.isProfileAddress ? "Current account address" : "Saved address"}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] leading-5 text-slate-500">
                          {capitalizeWords(address.addressLine)}
                        </p>
                      </div>
                    ))
                  ) : (
                    customerOrders.length ? (
                      customerOrders.map((order) => (
                        <div key={order.id} className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <strong className="text-slate-700">{order.orderId}</strong>
                            <strong className="text-slate-800">₹{order.total}</strong>
                          </div>
                          <p className="mt-1 text-[10px] capitalize text-slate-500">
                            {order.status} · {order.deliveryStatus.replace(/_/g, " ")} ·{" "}
                            {createdLabel(order.createdAt)}
                          </p>
                          <p className="mt-1 text-[10px] leading-5 text-slate-500">
                            {order.items
                              .map((item) => `${item.name} × ${item.quantity}`)
                              .join(", ")}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-400">
                        No orders are linked to this customer yet.
                      </p>
                    )
                  )}
                </div>
              )}
            </article>
          );
        })}
        {!visibleCustomers.length && (
          <p className="border-b border-slate-100 p-10 text-center text-sm text-slate-400 last:border-b-0">
            {customers.length
              ? "No customers match your search."
              : "No customer accounts yet. Verified signups will appear here."}
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500" aria-live="polite">
          Showing{" "}
          {visibleCustomers.length ? firstVisibleIndex + 1 : 0}-
          {Math.min(firstVisibleIndex + pageSize, visibleCustomers.length)} of{" "}
          {visibleCustomers.length} matching customers
        </p>
        <div className="flex flex-wrap items-center justify-end gap-2 text-[10px]">
          <label className="flex items-center gap-1.5 font-semibold text-slate-500">
            Rows per page
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setCurrentPage(1);
              }}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-700"
            >
              {[5, 10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <span className="px-1 font-semibold text-slate-500">
            Page {activePage} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage(activePage - 1)}
            disabled={activePage <= 1}
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(activePage + 1)}
            disabled={activePage >= pageCount}
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
      {deleteTarget && (
        <div className="fixed inset-x-4 top-5 z-50 mx-auto max-h-[calc(100dvh-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-rose-100 bg-white p-4 shadow-xl">
          <div
            role="alertdialog"
            aria-labelledby="delete-customer-confirmation-title"
            aria-describedby="delete-customer-confirmation-description"
          >
            <h2
              id="delete-customer-confirmation-title"
              className="text-sm font-bold text-slate-900"
            >
              Delete customer?
            </h2>
            <p
              id="delete-customer-confirmation-description"
              className="mt-1 text-xs leading-5 text-slate-600"
            >
              Are you sure you want to delete {deleteTarget.name}? This permanently removes their
              login, profile, saved addresses, and linked orders.
            </p>
            {deleteError && (
              <p role="alert" className="mt-2 text-xs font-semibold text-rose-700">
                {deleteError}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={isDeleting}
                className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
