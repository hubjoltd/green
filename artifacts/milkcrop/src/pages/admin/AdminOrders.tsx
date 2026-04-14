import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Eye, Search, Truck, CheckCircle, AlertCircle, Loader2,
  FileText, Phone, MapPin, Package, CreditCard, Banknote, ChevronDown, AlertTriangle, Clock,
} from "lucide-react";
import {
  useListOrders, useUpdateOrderStatus, useGetOrder,
  getListOrdersQueryKey, getGetOrderQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import InvoiceModal from "@/components/InvoiceModal";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
type OrderStatus = typeof STATUSES[number];

const FILTER_STATUSES = [...STATUSES, "pending_payment", "abandoned", "payment_failed"] as const;
type FilterStatus = typeof FILTER_STATUSES[number];

const STATUS_CONFIG: Record<FilterStatus, { label: string; color: string; dot: string }> = {
  pending:         { label: "Pending",         color: "bg-amber-100 text-amber-700 border-amber-200",    dot: "bg-amber-500" },
  confirmed:       { label: "Confirmed",       color: "bg-blue-100 text-blue-700 border-blue-200",       dot: "bg-blue-500" },
  shipped:         { label: "Shipped",         color: "bg-purple-100 text-purple-700 border-purple-200", dot: "bg-purple-500" },
  delivered:       { label: "Delivered",       color: "bg-green-100 text-green-700 border-green-200",    dot: "bg-green-500" },
  cancelled:       { label: "Cancelled",       color: "bg-red-100 text-red-700 border-red-200",          dot: "bg-red-500" },
  pending_payment: { label: "Awaiting Pay",    color: "bg-yellow-100 text-yellow-700 border-yellow-200", dot: "bg-yellow-500" },
  abandoned:       { label: "Abandoned",       color: "bg-orange-100 text-orange-700 border-orange-200", dot: "bg-orange-500" },
  payment_failed:  { label: "Payment Failed",  color: "bg-rose-100 text-rose-700 border-rose-200",       dot: "bg-rose-500" },
};

function StatusPill({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as OrderStatus] ?? { label: status, color: "bg-gray-100 text-gray-600 border-gray-200", dot: "bg-gray-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function PaymentBadge({ mode }: { mode?: string }) {
  const isOnline = mode === "online";
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
      isOnline ? "bg-green-100 text-green-700 border-green-200" : "bg-orange-100 text-orange-700 border-orange-200"
    }`}>
      {isOnline ? <CreditCard className="w-3 h-3" /> : <Banknote className="w-3 h-3" />}
      {isOnline ? "Online" : "COD"}
    </span>
  );
}

interface ShipmentResult {
  awb?: string;
  trackingUrl?: string;
  courier?: string;
  [key: string]: unknown;
}

interface ConfirmState {
  orderId: number;
  toStatus: OrderStatus;
  source: "table" | "modal";
}

interface AbandonedOrder {
  id: number; customerName: string; customerPhone?: string; customerEmail?: string;
  total: number; status: string; items: any[]; createdAt?: string; minutesAgo: number;
  city?: string; paymentMode?: string;
}

export default function AdminOrders() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [showAbandoned, setShowAbandoned] = useState(false);
  const [abandonedOrders, setAbandonedOrders] = useState<AbandonedOrder[]>([]);
  const [loadingAbandoned, setLoadingAbandoned] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState<number | null>(null);
  const [shipping, setShipping] = useState(false);
  const [shipmentResult, setShipmentResult] = useState<ShipmentResult | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const qc = useQueryClient();

  const fetchAbandoned = async () => {
    setLoadingAbandoned(true);
    try {
      const r = await fetch(`${BASE}/api/orders/abandoned`);
      if (r.ok) setAbandonedOrders(await r.json());
    } catch { /* non-blocking */ }
    finally { setLoadingAbandoned(false); }
  };

  useEffect(() => { fetchAbandoned(); }, []);

  const { data: orders = [], isLoading } = useListOrders(
    statusFilter ? { status: statusFilter as FilterStatus } : {}
  );
  const { data: selectedOrder, isLoading: loadingOrder } = useGetOrder(
    selectedOrderId ?? 0,
    { query: { enabled: !!selectedOrderId, queryKey: getGetOrderQueryKey(selectedOrderId ?? 0) } }
  );
  const updateStatus = useUpdateOrderStatus();

  const filtered = orders.filter((o) =>
    !search ||
    o.customerName.toLowerCase().includes(search.toLowerCase()) ||
    o.customerPhone?.includes(search) ||
    String(o.id).includes(search)
  );

  // Stats
  const totalRevenue = orders.reduce((s, o) => s + (o.status !== "cancelled" ? Number(o.total) : 0), 0);
  const countByStatus = (s: string) => orders.filter((o) => o.status === s).length;

  const requestStatusChange = (id: number, status: string, source: "table" | "modal" = "table") => {
    const currentOrder = orders.find((o) => o.id === id) ?? (selectedOrder?.id === id ? selectedOrder : null);
    if (currentOrder && currentOrder.status === status) return;
    setConfirm({ orderId: id, toStatus: status as OrderStatus, source });
  };

  const handleStatusChange = (id: number, status: string) => {
    updateStatus.mutate(
      { id, data: { status: status as OrderStatus } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          qc.invalidateQueries({ queryKey: getGetOrderQueryKey(id) });
          toast.success("Status updated");
        },
      }
    );
  };

  const doConfirmedStatusChange = () => {
    if (!confirm) return;
    const { orderId, toStatus } = confirm;
    setConfirm(null);
    handleStatusChange(orderId, toStatus);
  };

  const handleCreateShipment = async () => {
    if (!selectedOrderId) return;
    setShipping(true);
    setShipmentResult(null);
    try {
      const r = await fetch(`${BASE}/api/orders/${selectedOrderId}/ship`, { method: "POST" });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "Failed to create shipment");
      } else {
        setShipmentResult(data.shipment ?? {});
        toast.success("Shipment created on fship!");
        handleStatusChange(selectedOrderId, "shipped");
      }
    } catch {
      toast.error("Network error creating shipment");
    } finally {
      setShipping(false);
    }
  };

  const openOrder = (id: number) => {
    setSelectedOrderId(id);
    setShipmentResult(null);
  };

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-0.5">Orders</h1>
          <p className="text-green-300 text-sm">{orders.length} total orders · ₹{totalRevenue.toLocaleString("en-IN")} revenue</p>
        </div>
        <button
          onClick={() => { setShowAbandoned(!showAbandoned); if (!showAbandoned) fetchAbandoned(); }}
          className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            showAbandoned ? "bg-orange-500 text-white shadow-lg" : "bg-orange-100 text-orange-700 hover:bg-orange-200"
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Abandoned Payments
          {abandonedOrders.length > 0 && (
            <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold ${showAbandoned ? "bg-white/20 text-white" : "bg-orange-500 text-white"}`}>
              {abandonedOrders.length}
            </span>
          )}
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        {STATUSES.map((s) => {
          const cfg = STATUS_CONFIG[s];
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? "" : s)}
              className={`bg-white rounded-2xl px-4 py-3 text-left border-2 transition-all ${
                statusFilter === s ? "border-yellow-400 shadow-md" : "border-transparent shadow-sm hover:border-gray-200"
              }`}
            >
              <div className="text-xl font-bold text-dark-green">{countByStatus(s)}</div>
              <div className={`text-xs font-semibold mt-0.5 ${cfg.color.split(" ")[1]}`}>{cfg.label}</div>
            </button>
          );
        })}
      </div>

      {/* Search & Filter bar */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <button
          onClick={() => setStatusFilter("")}
          className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
            statusFilter === "" ? "bg-yellow-400 text-gray-900" : "bg-green-800/50 text-green-200 hover:bg-green-700/50 border border-green-700"
          }`}
        >
          All Orders
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(statusFilter === s ? "" : s)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors capitalize ${
              statusFilter === s ? "bg-yellow-400 text-gray-900" : "bg-green-800/50 text-green-200 hover:bg-green-700/50 border border-green-700"
            }`}
          >
            {STATUS_CONFIG[s].label}
          </button>
        ))}
        <span className="w-px h-5 bg-green-700 mx-1" />
        {(["pending_payment", "abandoned", "payment_failed"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(statusFilter === s ? "" : s)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              statusFilter === s ? "bg-orange-400 text-gray-900" : "bg-orange-900/40 text-orange-200 hover:bg-orange-800/50 border border-orange-700"
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            {STATUS_CONFIG[s].label}
          </button>
        ))}
        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, ID..."
            className="pl-9 pr-4 py-2 rounded-full border border-amber-200 bg-white text-sm focus:outline-none w-56"
          />
        </div>
      </div>

      {/* Abandoned Orders Panel */}
      {showAbandoned && (
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-bold text-white">Abandoned Payments</h2>
            </div>
            <span className="text-sm text-orange-300">Customers who started payment but didn't complete it</span>
            <button onClick={fetchAbandoned} className="ml-auto text-xs text-orange-300 hover:text-white flex items-center gap-1">
              {loadingAbandoned ? <Loader2 className="w-3 h-3 animate-spin" /> : "↻"} Refresh
            </button>
          </div>
          {loadingAbandoned ? (
            <div className="bg-white rounded-2xl h-40 animate-pulse" />
          ) : abandonedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400">
              <CheckCircle className="w-10 h-10 mx-auto mb-3 text-green-400" />
              <p className="font-semibold">No abandoned payments</p>
              <p className="text-sm mt-1">All customers completed their payments</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-orange-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-orange-50 border-b border-orange-100">
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-orange-600 uppercase tracking-wider">Order</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-orange-600 uppercase tracking-wider">Customer</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-orange-600 uppercase tracking-wider">Items</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-orange-600 uppercase tracking-wider">Amount</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-orange-600 uppercase tracking-wider">Time Since</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-orange-600 uppercase tracking-wider">Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-orange-50">
                    {abandonedOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-orange-50/40 transition-colors">
                        <td className="px-5 py-4">
                          <span className="font-bold text-orange-700 text-base">#{order.id}</span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-gray-900">{order.customerName}</div>
                          {order.customerPhone && (
                            <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                              <Phone className="w-3 h-3" />
                              <a href={`tel:${order.customerPhone}`} className="hover:text-orange-600">{order.customerPhone}</a>
                            </div>
                          )}
                          {order.city && <div className="text-xs text-gray-400 mt-0.5">{order.city}</div>}
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-sm text-gray-700">{order.items.length} item{order.items.length !== 1 ? "s" : ""}</div>
                          <div className="text-xs text-gray-400 max-w-[140px] truncate">
                            {order.items.map((i: any) => i.productName).join(", ")}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-bold text-gray-900">₹{Number(order.total).toLocaleString("en-IN")}</span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-sm">
                            <Clock className="w-3.5 h-3.5 text-orange-400" />
                            <span className={order.minutesAgo < 30 ? "text-amber-600 font-semibold" : "text-red-600 font-semibold"}>
                              {order.minutesAgo < 60 ? `${order.minutesAgo}m ago` : `${Math.floor(order.minutesAgo / 60)}h ${order.minutesAgo % 60}m ago`}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {order.status === "pending_payment" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Awaiting Payment
                            </span>
                          ) : order.status === "abandoned" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 border border-orange-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Abandoned
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Payment Failed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-orange-50 bg-orange-50/30 text-xs text-orange-600">
                Total abandoned value: <strong>₹{abandonedOrders.reduce((s, o) => s + Number(o.total), 0).toLocaleString("en-IN")}</strong>
                &nbsp;·&nbsp;Orders older than 30 minutes are auto-marked as abandoned
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table */}
      {!showAbandoned && isLoading ? (
        <div className="bg-white rounded-2xl h-64 animate-pulse" />
      ) : !showAbandoned && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Order</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Location</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Items</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Payment</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-5 py-3.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center text-gray-400">
                      <Package className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      No orders found
                    </td>
                  </tr>
                ) : filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Order ID */}
                    <td className="px-5 py-4">
                      <span className="font-bold text-dark-green text-base">#{order.id}</span>
                    </td>

                    {/* Customer */}
                    <td className="px-5 py-4">
                      <div className="font-semibold text-gray-900 leading-tight">{order.customerName}</div>
                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                        <Phone className="w-3 h-3" />
                        {order.customerPhone || "—"}
                      </div>
                      {order.customerEmail && (
                        <div className="text-xs text-gray-400 truncate max-w-[160px]">{order.customerEmail}</div>
                      )}
                    </td>

                    {/* Location */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 text-sm text-gray-700">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="font-medium">{order.city || "—"}</span>
                      </div>
                      {(order as any).pincode && (
                        <div className="text-xs text-gray-400 mt-0.5 pl-5">{(order as any).pincode}</div>
                      )}
                    </td>

                    {/* Items */}
                    <td className="px-5 py-4">
                      <div className="text-sm text-gray-700">
                        {order.items.length} item{order.items.length !== 1 ? "s" : ""}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5 max-w-[140px] truncate">
                        {order.items.map((i: any) => i.productName).join(", ")}
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="px-5 py-4">
                      <span className="font-bold text-gray-900 text-base">₹{Number(order.total).toLocaleString("en-IN")}</span>
                    </td>

                    {/* Payment Mode */}
                    <td className="px-5 py-4">
                      <PaymentBadge mode={(order as any).paymentMode} />
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <div className="relative">
                        <select
                          value={order.status}
                          onChange={(e) => requestStatusChange(order.id, e.target.value, "table")}
                          className={`appearance-none text-xs font-semibold border rounded-full px-3 py-1.5 pr-7 focus:outline-none focus:ring-2 focus:ring-yellow-400 cursor-pointer ${
                            STATUS_CONFIG[order.status as OrderStatus]?.color ?? "bg-gray-100 text-gray-600 border-gray-200"
                          }`}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s} className="capitalize bg-white text-gray-800">{STATUS_CONFIG[s].label}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60" />
                      </div>
                    </td>

                    {/* Date */}
                    <td className="px-5 py-4">
                      <div className="text-sm text-gray-700">
                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}
                      </div>
                      <div className="text-xs text-gray-400">
                        {order.createdAt ? new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : ""}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openOrder(order.id)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { openOrder(order.id); setTimeout(handleCreateShipment, 500); }}
                          title="Create Shipment"
                          className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        >
                          <Truck className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedOrderId(order.id); setInvoiceOrderId(order.id); }}
                          title="Generate Invoice"
                          className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          {filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-50 bg-gray-50/50 flex items-center justify-between text-xs text-gray-500">
              <span>Showing {filtered.length} of {orders.length} orders</span>
              <span>Total collected: <strong className="text-dark-green">₹{filtered.filter(o => o.status !== "cancelled").reduce((s, o) => s + Number(o.total), 0).toLocaleString("en-IN")}</strong></span>
            </div>
          )}
        </div>
      )}

      {/* Order Detail Modal */}
      <AnimatePresence>
        {selectedOrderId && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 pb-0">
                <div>
                  <h2 className="text-xl font-bold text-dark-green">Order #{selectedOrderId}</h2>
                  {selectedOrder && (
                    <div className="flex items-center gap-2 mt-1">
                      <StatusPill status={selectedOrder.status} />
                      <PaymentBadge mode={(selectedOrder as any).paymentMode} />
                    </div>
                  )}
                </div>
                <button onClick={() => setSelectedOrderId(null)} className="p-2 hover:bg-gray-100 rounded-xl">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {loadingOrder ? (
                <div className="h-40 animate-pulse bg-gray-100 rounded-xl m-6" />
              ) : selectedOrder && (
                <div className="p-6 space-y-5">
                  {/* Customer */}
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Customer Details</div>
                    <div className="space-y-1.5">
                      <div className="font-bold text-gray-900">{selectedOrder.customerName}</div>
                      <div className="flex items-center gap-1.5 text-sm text-gray-600">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        {selectedOrder.customerPhone}
                      </div>
                      <div className="text-sm text-gray-500">{selectedOrder.customerEmail}</div>
                    </div>
                  </div>

                  {/* Address */}
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Delivery Address</div>
                    <div className="flex items-start gap-2 text-sm text-gray-700">
                      <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <div>{selectedOrder.shippingAddress}</div>
                        <div className="text-gray-500 mt-0.5">{selectedOrder.city} — {selectedOrder.pincode}</div>
                      </div>
                    </div>
                  </div>

                  {/* Items */}
                  <div>
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Order Items</div>
                    <div className="space-y-2">
                      {selectedOrder.items.map((item: any, i: number) => (
                        <div key={i} className="bg-gray-50 rounded-xl p-3 flex items-center justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-gray-900">{item.productName}</span>
                              {item.price === 0 && (
                                <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">FREE GIFT</span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {item.weight && `${item.weight} · `}Qty: {item.quantity} · ₹{item.price}/unit
                            </div>
                          </div>
                          <div className="font-bold text-dark-green text-sm">
                            {item.price === 0 ? "FREE" : `₹${(item.price * item.quantity).toLocaleString("en-IN")}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Total + Payment */}
                  <div className="bg-dark-green rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <div className="text-green-300 text-xs font-semibold mb-0.5">Order Total</div>
                      <div className="text-yellow-400 font-black text-2xl">₹{Number(selectedOrder.total).toLocaleString("en-IN")}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-green-300 text-xs font-semibold mb-1">Payment Mode</div>
                      <PaymentBadge mode={(selectedOrder as any).paymentMode} />
                    </div>
                  </div>

                  {/* Status changer */}
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Update Status</div>
                    <div className="grid grid-cols-3 gap-2">
                      {STATUSES.map((s) => {
                        const cfg = STATUS_CONFIG[s];
                        const isActive = selectedOrder.status === s;
                        return (
                          <button
                            key={s}
                            onClick={() => requestStatusChange(selectedOrderId, s, "modal")}
                            disabled={isActive}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border-2 transition-all ${
                              isActive
                                ? cfg.color + " border-current cursor-default"
                                : s === "cancelled"
                                ? "border-red-200 text-red-500 hover:bg-red-50 bg-white"
                                : "border-gray-200 text-gray-500 hover:border-gray-300 bg-white"
                            }`}
                          >
                            {cfg.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Invoice */}
                  <button
                    onClick={() => setInvoiceOrderId(selectedOrderId)}
                    className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 rounded-2xl transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    Generate Invoice &amp; Send via WhatsApp
                  </button>

                  {/* fship */}
                  <div className="border-t border-gray-100 pt-4">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Shipping (fship)</div>
                    {shipmentResult ? (
                      <div className="bg-green-50 rounded-2xl p-4 border border-green-200">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <span className="font-bold text-green-800">Shipment Created!</span>
                        </div>
                        {shipmentResult.awb && <div className="text-sm text-gray-700"><span className="font-semibold">AWB:</span> {String(shipmentResult.awb)}</div>}
                        {shipmentResult.courier && <div className="text-sm text-gray-700"><span className="font-semibold">Courier:</span> {String(shipmentResult.courier)}</div>}
                        {shipmentResult.trackingUrl && (
                          <a href={String(shipmentResult.trackingUrl)} target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-xs text-green-700 underline font-medium">
                            Track Shipment →
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="bg-amber-50 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-700">
                          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          <span>This will push the order to your fship dashboard and mark it as Shipped. Make sure your server IP is whitelisted in fship settings first.</span>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                          onClick={handleCreateShipment}
                          disabled={shipping}
                          className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 rounded-2xl transition-colors disabled:opacity-60"
                        >
                          {shipping ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : <><Truck className="w-4 h-4" /> Ship with fship</>}
                        </motion.button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Invoice Modal */}
      <AnimatePresence>
        {invoiceOrderId && selectedOrder && selectedOrder.id === invoiceOrderId && (
          <InvoiceModal order={selectedOrder as any} onClose={() => setInvoiceOrderId(null)} />
        )}
      </AnimatePresence>

      {/* Status Change Confirmation Dialog */}
      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl"
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                confirm.toStatus === "cancelled" ? "bg-red-100" : "bg-yellow-100"
              }`}>
                <AlertTriangle className={`w-6 h-6 ${confirm.toStatus === "cancelled" ? "text-red-600" : "text-yellow-600"}`} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {confirm.toStatus === "cancelled" ? "Cancel this order?" : `Mark as ${STATUS_CONFIG[confirm.toStatus]?.label}?`}
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                {confirm.toStatus === "cancelled"
                  ? `Order #${confirm.orderId} will be marked as cancelled. This is logged and cannot be undone easily.`
                  : `Order #${confirm.orderId} status will be changed to "${STATUS_CONFIG[confirm.toStatus]?.label}". This action will be recorded.`}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirm(null)}
                  className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={doConfirmedStatusChange}
                  className={`flex-1 py-3 rounded-2xl font-bold text-sm text-white transition-colors ${
                    confirm.toStatus === "cancelled"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-dark-green hover:bg-green-800"
                  }`}
                >
                  {confirm.toStatus === "cancelled" ? "Yes, Cancel" : "Yes, Update"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
