import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useListOrders, useUpdateOrderStatus, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Phone, Mail, MapPin, ShoppingBag, IndianRupee, Calendar,
  Package, CreditCard, Banknote, Clock, ChevronDown, AlertTriangle,
  X, CheckCircle, Eye, ChevronRight, History,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
type OrderStatus = typeof STATUSES[number];

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; dot: string; bg: string }> = {
  pending:   { label: "Pending",   color: "bg-amber-100 text-amber-700 border-amber-200",   dot: "bg-amber-500",  bg: "bg-amber-50" },
  confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-700 border-blue-200",      dot: "bg-blue-500",   bg: "bg-blue-50" },
  shipped:   { label: "Shipped",   color: "bg-purple-100 text-purple-700 border-purple-200", dot: "bg-purple-500", bg: "bg-purple-50" },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-700 border-green-200",   dot: "bg-green-500",  bg: "bg-green-50" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200",         dot: "bg-red-500",    bg: "bg-red-50" },
};

interface AuditLog {
  id: number;
  fromStatus: string | null;
  toStatus: string;
  changedBy: string | null;
  note: string | null;
  createdAt: string;
}

interface OrderWithAudit {
  id: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  pincode: string;
  status: string;
  paymentMode: string;
  total: number;
  items: Array<{ productId: number; productName: string; quantity: number; price: number; weight?: string }>;
  createdAt: string;
  updatedAt: string;
  auditLogs: AuditLog[];
}

function StatusPill({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as OrderStatus] ?? { label: status, color: "bg-gray-100 text-gray-600 border-gray-200", dot: "bg-gray-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl"
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${danger ? "bg-red-100" : "bg-yellow-100"}`}>
              <AlertTriangle className={`w-6 h-6 ${danger ? "text-red-600" : "text-yellow-600"}`} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
            <p className="text-sm text-gray-600 mb-6">{message}</p>
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                className="flex-1 py-3 rounded-2xl border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className={`flex-1 py-3 rounded-2xl font-bold text-sm text-white transition-colors ${
                  danger ? "bg-red-600 hover:bg-red-700" : "bg-dark-green hover:bg-green-800"
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function AdminCustomerDetail() {
  const [, params] = useRoute("/admin/customers/:phone");
  const [, navigate] = useLocation();
  const phone = decodeURIComponent(params?.phone ?? "");

  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<{ orderId: number; toStatus: OrderStatus } | null>(null);
  const [customerOrders, setCustomerOrders] = useState<OrderWithAudit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const { data: allOrders = [] } = useListOrders({});
  const updateStatus = useUpdateOrderStatus();
  const qc = useQueryClient();

  const loadCustomerOrders = async () => {
    if (loaded) return;
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/customers/${encodeURIComponent(phone)}/orders`);
      if (res.ok) {
        const data = await res.json();
        setCustomerOrders(data);
      }
    } catch {
      toast.error("Failed to load customer orders");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  };

  if (!loaded && !loading) loadCustomerOrders();

  const orders = customerOrders ?? [];

  const customer = allOrders.find((o) => o.customerPhone === phone);
  const name = customer?.customerName ?? phone;
  const email = customer?.customerEmail ?? "";
  const city = customer?.city ?? "";
  const pincode = (customer as any)?.pincode ?? "";
  const address = customer?.shippingAddress ?? "";

  const totalSpent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total), 0);
  const orderCount = orders.length;
  const isRepeat = orderCount > 1;

  const handleStatusChange = (orderId: number, toStatus: OrderStatus) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    if (toStatus === order.status) return;
    setConfirm({ orderId, toStatus });
  };

  const doStatusChange = () => {
    if (!confirm) return;
    const { orderId, toStatus } = confirm;
    setConfirm(null);
    updateStatus.mutate(
      { id: orderId, data: { status: toStatus } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          setCustomerOrders((prev) =>
            prev
              ? prev.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        status: toStatus,
                        auditLogs: [
                          ...o.auditLogs,
                          {
                            id: Date.now(),
                            fromStatus: o.status,
                            toStatus,
                            changedBy: localStorage.getItem("milkcrop_admin_user") ?? "admin",
                            note: null,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }
                    : o
                )
              : prev
          );
          toast.success("Order status updated");
        },
        onError: () => toast.error("Failed to update status"),
      }
    );
  };

  const confirmInfo = confirm
    ? {
        title: confirm.toStatus === "cancelled" ? "Cancel this order?" : `Change status to ${STATUS_CONFIG[confirm.toStatus]?.label}?`,
        message:
          confirm.toStatus === "cancelled"
            ? "This will mark the order as cancelled. This action is logged and cannot be undone easily."
            : `Are you sure you want to change the status to "${STATUS_CONFIG[confirm.toStatus]?.label}"? This will be recorded in the audit log.`,
        danger: confirm.toStatus === "cancelled",
        confirmLabel: confirm.toStatus === "cancelled" ? "Yes, Cancel Order" : "Yes, Update",
      }
    : null;

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate("/admin/customers")} className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="h-8 w-48 bg-white/20 rounded-xl animate-pulse" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="bg-white rounded-2xl h-32 animate-pulse" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate("/admin/customers")}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white">{name}</h1>
          <p className="text-green-300 text-sm mt-0.5">Customer Profile & Order History</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Profile card */}
        <div className="space-y-4">
          {/* Avatar + name */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-2xl bg-yellow-400 flex items-center justify-center text-dark-green font-black text-2xl flex-shrink-0">
                {name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="font-bold text-gray-900 text-lg leading-tight">{name}</div>
                {isRepeat && (
                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">Repeat Customer</span>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {phone && (
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4 text-green-700" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 font-medium">Phone</div>
                    <a href={`https://wa.me/${phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"
                      className="text-sm font-semibold text-gray-900 hover:text-green-700 transition-colors">
                      {phone}
                    </a>
                  </div>
                </div>
              )}
              {email && (
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4 text-blue-700" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 font-medium">Email</div>
                    <div className="text-sm font-semibold text-gray-900 break-all">{email}</div>
                  </div>
                </div>
              )}
              {city && (
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-4 h-4 text-orange-700" />
                  </div>
                  <div>
                    <div className="text-xs text-gray-400 font-medium">Location</div>
                    <div className="text-sm font-semibold text-gray-900">{city}{pincode ? ` — ${pincode}` : ""}</div>
                    {address && <div className="text-xs text-gray-500 mt-0.5 leading-relaxed">{address}</div>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-4 shadow-sm text-center">
              <ShoppingBag className="w-5 h-5 text-dark-green mx-auto mb-1" />
              <div className="text-2xl font-black text-dark-green">{orderCount}</div>
              <div className="text-xs text-gray-500">Orders</div>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm text-center">
              <IndianRupee className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <div className="text-2xl font-black text-dark-green">{totalSpent.toLocaleString("en-IN")}</div>
              <div className="text-xs text-gray-500">Total Spent</div>
            </div>
          </div>

          {/* Quick links */}
          <a
            href={`https://wa.me/${phone.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-bold text-sm transition-colors shadow-sm"
          >
            <Phone className="w-4 h-4" />
            Message on WhatsApp
          </a>
        </div>

        {/* RIGHT: Orders + audit logs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="text-sm font-bold text-white/80 uppercase tracking-wider px-1">
            Orders ({orderCount})
          </div>

          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400">
              <Package className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              No orders found
            </div>
          ) : orders.map((order) => {
            const isExpanded = expandedOrder === order.id;
            const cfg = STATUS_CONFIG[order.status as OrderStatus] ?? STATUS_CONFIG.pending;

            return (
              <div key={order.id} className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                {/* Order header row */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50/70 transition-colors"
                  onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                >
                  <div className="w-10 h-10 rounded-xl bg-dark-green/10 flex items-center justify-center flex-shrink-0">
                    <Package className="w-5 h-5 text-dark-green" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-dark-green">#{order.id}</span>
                      <StatusPill status={order.status} />
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                        order.paymentMode === "online"
                          ? "bg-green-100 text-green-700 border-green-200"
                          : "bg-orange-100 text-orange-700 border-orange-200"
                      }`}>
                        {order.paymentMode === "online" ? <CreditCard className="w-3 h-3" /> : <Banknote className="w-3 h-3" />}
                        {order.paymentMode === "online" ? "Online" : "COD"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <span>{order.items.length} item{order.items.length !== 1 ? "s" : ""}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-black text-gray-900">₹{Number(order.total).toLocaleString("en-IN")}</div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ${isExpanded ? "rotate-90" : ""}`} />
                </div>

                {/* Expanded content */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-gray-100"
                    >
                      <div className="p-4 space-y-4">
                        {/* Items */}
                        <div>
                          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Items</div>
                          <div className="space-y-2">
                            {order.items.map((item, i) => (
                              <div key={i} className="bg-gray-50 rounded-xl p-3 flex items-center justify-between gap-3">
                                <div>
                                  <div className="font-semibold text-sm text-gray-900">{item.productName}</div>
                                  <div className="text-xs text-gray-500 mt-0.5">
                                    {item.weight ? `${item.weight} · ` : ""}Qty: {item.quantity} · ₹{item.price}/unit
                                  </div>
                                </div>
                                <div className="font-bold text-dark-green text-sm">₹{(item.price * item.quantity).toLocaleString("en-IN")}</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Address */}
                        <div className="bg-gray-50 rounded-xl p-3">
                          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Delivery Address</div>
                          <div className="flex items-start gap-1.5 text-sm text-gray-700">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                            <span>{order.shippingAddress}, {order.city} — {order.pincode}</span>
                          </div>
                        </div>

                        {/* Status changer */}
                        <div>
                          <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Update Status</div>
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {STATUSES.map((s) => {
                              const sCfg = STATUS_CONFIG[s];
                              const isActive = order.status === s;
                              return (
                                <button
                                  key={s}
                                  onClick={() => handleStatusChange(order.id, s)}
                                  disabled={isActive}
                                  className={`py-2 px-2 rounded-xl text-xs font-bold border-2 transition-all ${
                                    isActive
                                      ? `${sCfg.color} border-current cursor-default`
                                      : s === "cancelled"
                                      ? "border-red-200 text-red-500 hover:bg-red-50 bg-white"
                                      : "border-gray-200 text-gray-500 hover:border-gray-300 bg-white"
                                  }`}
                                >
                                  {sCfg.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Audit logs */}
                        {(() => {
                          const syntheticEntry = {
                            id: -order.id,
                            fromStatus: null,
                            toStatus: "pending",
                            changedBy: "customer",
                            note: "Order placed",
                            createdAt: order.createdAt,
                          };
                          const logs = order.auditLogs.length > 0 ? order.auditLogs : [syntheticEntry];
                          return (
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <History className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Audit Log</span>
                              </div>
                              <div className="space-y-1.5">
                                {logs.map((log) => {
                                  const fromCfg = log.fromStatus ? STATUS_CONFIG[log.fromStatus as OrderStatus] : null;
                                  const toCfg = STATUS_CONFIG[log.toStatus as OrderStatus];
                                  return (
                                    <div key={log.id} className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                                      <Clock className="w-3 h-3 text-gray-400 flex-shrink-0" />
                                      <span className="flex-1">
                                        {log.note === "Order placed" ? (
                                          <span className="text-gray-500 italic">Order placed by customer</span>
                                        ) : fromCfg ? (
                                          <>
                                            <span className={`font-semibold px-1.5 py-0.5 rounded-full ${fromCfg.color}`}>{fromCfg.label}</span>
                                            {" → "}
                                            <span className={`font-semibold px-1.5 py-0.5 rounded-full ${toCfg?.color}`}>{toCfg?.label ?? log.toStatus}</span>
                                          </>
                                        ) : (
                                          <span className={`font-semibold px-1.5 py-0.5 rounded-full ${toCfg?.color}`}>Order created as {toCfg?.label ?? log.toStatus}</span>
                                        )}
                                        {log.changedBy && log.note !== "Order placed" && <span className="text-gray-400 ml-1">by {log.changedBy}</span>}
                                      </span>
                                      <span className="text-gray-400 flex-shrink-0">
                                        {new Date(log.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })},{" "}
                                        {new Date(log.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirm Dialog */}
      {confirmInfo && (
        <ConfirmDialog
          open={!!confirm}
          title={confirmInfo.title}
          message={confirmInfo.message}
          danger={confirmInfo.danger}
          confirmLabel={confirmInfo.confirmLabel}
          onConfirm={doStatusChange}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
