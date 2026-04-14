import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, Package, CheckCircle, Truck, Clock, XCircle,
  MapPin, Loader2, ArrowRight, ExternalLink, MapPinned,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
  weight?: string;
}

interface Order {
  id: number;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  pincode: string;
  status: string;
  total: number;
  items: OrderItem[];
  awbCode?: string | null;
  shipmentId?: string | null;
  createdAt: string;
}

interface TrackingEvent {
  Activity?: string;
  activity?: string;
  status?: string;
  description?: string;
  Date?: string;
  date?: string;
  timestamp?: string;
  Time?: string;
  time?: string;
  location?: string;
  Location?: string;
  city?: string;
  [key: string]: unknown;
}

const ORDER_STEPS = [
  { key: "placed",    label: "Order Placed",    sub: "We've received your order",       icon: Package },
  { key: "confirmed", label: "Order Confirmed", sub: "Your order is being prepared",    icon: CheckCircle },
  { key: "shipped",   label: "Shipped",         sub: "Your order is on the way",        icon: Truck },
  { key: "delivered", label: "Delivered",       sub: "Order delivered successfully",    icon: CheckCircle },
];

const STATUS_STEP: Record<string, number> = {
  pending: 0, confirmed: 1, shipped: 2, delivered: 3, cancelled: -1,
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  pending:   { label: "Pending",   color: "text-amber-700",  bg: "bg-amber-100",  icon: Clock },
  confirmed: { label: "Confirmed", color: "text-blue-700",   bg: "bg-blue-100",   icon: CheckCircle },
  shipped:   { label: "Shipped",   color: "text-purple-700", bg: "bg-purple-100", icon: Truck },
  delivered: { label: "Delivered", color: "text-green-700",  bg: "bg-green-100",  icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "text-red-700",    bg: "bg-red-100",    icon: XCircle },
};

function maskPhone(phone: string) {
  if (phone.length >= 10) {
    return phone.slice(0, -6).replace(/./g, "•") + phone.slice(-4);
  }
  return "•".repeat(phone.length - 2) + phone.slice(-2);
}

function StatusTimeline({ status }: { status: string }) {
  const currentStep = STATUS_STEP[status] ?? 0;
  if (status === "cancelled") {
    return (
      <div className="flex flex-col items-center py-6 gap-3">
        <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
          <XCircle className="w-7 h-7 text-red-500" />
        </div>
        <p className="text-base font-bold text-red-500">Order Cancelled</p>
        <p className="text-sm text-gray-400 text-center">
          This order has been cancelled. Please contact us on WhatsApp if you need help.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-0">
      {ORDER_STEPS.map((step, i) => {
        const done = i <= currentStep;
        const active = i === currentStep;
        const Icon = step.icon;
        return (
          <div key={step.key} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all shadow-sm ${done ? "bg-dark-green" : "bg-gray-100"}`}>
                <Icon className={`w-4 h-4 ${done ? "text-white" : "text-gray-300"}`} />
              </div>
              {i < ORDER_STEPS.length - 1 && (
                <div className={`w-0.5 h-10 mt-1 rounded-full ${i < currentStep ? "bg-dark-green" : "bg-gray-100"}`} />
              )}
            </div>
            <div className="pb-10 pt-1">
              <p className={`text-sm font-bold ${done ? "text-gray-800" : "text-gray-300"}`}>{step.label}</p>
              <p className={`text-xs mt-0.5 ${active ? "text-dark-green font-semibold" : done ? "text-gray-400" : "text-gray-200"}`}>
                {active ? "▶ " : ""}{step.sub}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function TrackOrder() {
  const [inputId, setInputId] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [trackingEvents, setTrackingEvents] = useState<TrackingEvent[]>([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = inputId.trim().replace(/[^0-9]/g, "");
    if (!id) return;

    setLoading(true);
    setError(null);
    setOrder(null);
    setTrackingEvents([]);

    try {
      const r = await fetch(`${BASE}/api/orders/${id}`);
      if (r.status === 404) { setError("No order found with this ID. Please check and try again."); return; }
      if (!r.ok) throw new Error("Server error");
      const data: Order = await r.json();
      setOrder(data);

      // Fetch live tracking if AWB exists
      if (data.awbCode) {
        setTrackingLoading(true);
        fetch(`${BASE}/api/orders/${id}/tracking`)
          .then((tr) => tr.json())
          .then((td) => {
            const raw = td?.tracking;
            if (!raw) return;
            const arr: TrackingEvent[] = Array.isArray(raw)
              ? raw
              : Array.isArray(raw?.data)
              ? raw.data
              : Array.isArray(raw?.ShipmentData?.[0]?.Shipment?.Activities)
              ? raw.ShipmentData[0].Shipment.Activities
              : [];
            setTrackingEvents(arr);
          })
          .catch(() => {})
          .finally(() => setTrackingLoading(false));
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const statusCfg = order ? (STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending) : null;
  const StatusIcon = statusCfg?.icon ?? Clock;

  return (
    <div className="min-h-screen bg-amber-50 pt-24 pb-20">
      <div className="max-w-2xl mx-auto px-4">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 bg-dark-green/10 text-dark-green px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <Truck className="w-4 h-4" />
            Order Tracking
          </div>
          <h1 className="text-4xl font-black text-dark-green mb-3">Track Your Order</h1>
          <p className="text-gray-500 text-base">Enter your Order ID to get real-time updates on your delivery</p>
        </motion.div>

        {/* Search card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100 mb-6"
        >
          <form onSubmit={handleTrack} className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={inputId}
                onChange={(e) => setInputId(e.target.value)}
                placeholder="Enter Order ID (e.g. 1042)"
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-gray-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-gray-50"
              />
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={loading || !inputId.trim()}
              className="flex items-center gap-2 bg-dark-green text-white font-bold px-6 py-3.5 rounded-2xl hover:bg-green-800 transition-colors disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              {loading ? "Tracking…" : "Track"}
            </motion.button>
          </form>

          <p className="text-xs text-gray-400 mt-3 text-center">
            Your Order ID was sent to you via WhatsApp after placing the order
          </p>
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-center gap-3"
            >
              <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result */}
        <AnimatePresence>
          {order && statusCfg && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Order summary card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-xs text-gray-400 font-medium mb-1">ORDER ID</p>
                    <p className="text-2xl font-black text-dark-green">#{order.id}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${statusCfg.bg}`}>
                    <StatusIcon className={`w-3.5 h-3.5 ${statusCfg.color}`} />
                    <span className={`text-xs font-bold ${statusCfg.color}`}>{statusCfg.label}</span>
                  </div>
                </div>

                {/* Customer + address */}
                <div className="bg-amber-50 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Package className="w-4 h-4 text-amber-500 flex-shrink-0" />
                    <span className="text-gray-700 font-medium">{order.customerName}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-gray-500 text-xs">{maskPhone(order.customerPhone)}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-600 text-xs leading-relaxed">
                      {order.shippingAddress}, {order.city} — {order.pincode}
                    </span>
                  </div>
                </div>

                {/* Items */}
                <div className="mt-4 space-y-2">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🫙</span>
                        <div>
                          <p className="font-medium text-gray-800 text-xs">{item.productName}</p>
                          {item.weight && <p className="text-xs text-gray-400">{item.weight}</p>}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-dark-green">₹{(item.price * item.quantity).toLocaleString()}</p>
                        <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                  <div className="border-t border-amber-100 pt-2 flex justify-between">
                    <span className="text-xs text-gray-500 font-medium">Total</span>
                    <span className="text-sm font-black text-dark-green">₹{order.total.toLocaleString()}</span>
                  </div>
                </div>

                {order.awbCode && (
                  <div className="mt-4 flex items-center gap-2 bg-purple-50 rounded-xl px-4 py-2.5">
                    <MapPinned className="w-4 h-4 text-purple-500 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-purple-700 font-bold">AWB / Tracking Number</p>
                      <p className="text-sm font-mono text-purple-900">{order.awbCode}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Tracking timeline card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100">
                <h3 className="font-bold text-dark-green text-base mb-5">Delivery Progress</h3>

                {/* Always show status steps */}
                <StatusTimeline status={order.status} />

                {/* Live courier events if AWB exists */}
                {order.awbCode && (
                  <div className="mt-4 border-t border-amber-50 pt-5">
                    <h4 className="font-bold text-gray-700 text-sm mb-4 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-purple-500" /> Live Courier Updates
                    </h4>
                    {trackingLoading ? (
                      <div className="flex items-center gap-3 py-4">
                        <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                        <p className="text-sm text-gray-400">Fetching courier updates…</p>
                      </div>
                    ) : trackingEvents.length === 0 ? (
                      <p className="text-sm text-gray-400">
                        No courier scan events yet. Updates will appear here once the shipment moves.
                      </p>
                    ) : (
                      <div className="relative">
                        <div className="absolute left-3.5 top-2 bottom-2 w-0.5 bg-amber-100" />
                        <div className="space-y-4">
                          {trackingEvents.map((ev, i) => {
                            const activity = ev.Activity ?? ev.activity ?? ev.status ?? ev.description ?? "";
                            const date = ev.Date ?? ev.date ?? ev.timestamp ?? "";
                            const time = ev.Time ?? ev.time ?? "";
                            const loc = ev.location ?? ev.Location ?? ev.city ?? "";
                            return (
                              <div key={i} className="flex gap-4 relative">
                                <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center z-10 ${i === 0 ? "bg-dark-green" : "bg-amber-100"}`}>
                                  {i === 0
                                    ? <Truck className="w-3.5 h-3.5 text-white" />
                                    : <CheckCircle className="w-3.5 h-3.5 text-amber-500" />
                                  }
                                </div>
                                <div className="bg-amber-50 rounded-2xl px-4 py-3 flex-1">
                                  <p className={`text-sm font-semibold ${i === 0 ? "text-dark-green" : "text-gray-700"}`}>
                                    {String(activity)}
                                  </p>
                                  {loc && (
                                    <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                                      <MapPin className="w-3 h-3" />{String(loc)}
                                    </p>
                                  )}
                                  {(date || time) && (
                                    <p className="text-xs text-gray-400 mt-1">
                                      {String(date)}{date && time ? " · " : ""}{String(time)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <a
                      href={`https://fship.in/tracking?awb=${order.awbCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 flex items-center justify-center gap-2 w-full py-3 rounded-2xl border-2 border-dark-green text-dark-green font-bold text-sm hover:bg-dark-green hover:text-white transition-all"
                    >
                      <ExternalLink className="w-4 h-4" /> View on Courier Website
                    </a>
                  </div>
                )}
              </div>

              {/* Help CTA */}
              <div className="bg-dark-green rounded-3xl p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-white font-bold text-sm">Need help with your order?</p>
                  <p className="text-green-300 text-xs mt-0.5">Our team is available 9am–7pm</p>
                </div>
                <a
                  href={`https://wa.me/918096669552?text=Hi! I need help with Order %23${order.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 flex items-center gap-2 bg-[#25D366] text-white font-bold px-4 py-2.5 rounded-xl text-xs hover:bg-green-500 transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  WhatsApp Us
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state */}
        {!order && !error && !loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="w-20 h-20 rounded-3xl bg-dark-green/10 flex items-center justify-center mx-auto mb-4">
              <Truck className="w-10 h-10 text-dark-green/40" />
            </div>
            <p className="text-gray-400 text-sm">Enter your Order ID above to get started</p>
            <p className="text-gray-300 text-xs mt-1">Found in your order confirmation WhatsApp message</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
