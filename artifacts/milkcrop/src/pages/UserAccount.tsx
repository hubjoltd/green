import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User, ShoppingBag, MapPin, LogOut, RefreshCw, ChevronRight,
  Package, CheckCircle, Truck, Clock, XCircle, Edit3, Save, Phone,
  Mail, Home, Star, Loader2, ArrowRight, ShieldCheck, Navigation, X,
  MapPinned, ExternalLink,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useUser } from "@/context/UserContext";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function lookupPincode(pin: string) {
  try {
    const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    const data = await r.json();
    if (data?.[0]?.Status === "Success" && data[0].PostOffice?.length > 0) {
      const po = data[0].PostOffice[0];
      return { city: po.District, state: po.State };
    }
  } catch {}
  return null;
}

async function reverseGeocode(lat: number, lon: number) {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { "Accept-Language": "en" } }
    );
    const d = await r.json();
    const a = d.address || {};
    return {
      address: [a.road, a.suburb, a.neighbourhood].filter(Boolean).join(", "),
      city: a.city || a.town || a.village || a.county || "",
      state: a.state || "",
      pincode: a.postcode || "",
    };
  } catch {}
  return null;
}

type Tab = "orders" | "profile" | "addresses";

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
  customerEmail: string;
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
  Date?: string;
  Time?: string;
  location?: string;
  [key: string]: unknown;
}

const ORDER_STEPS = [
  { key: "placed",    label: "Order Placed",      sub: "We've received your order",          icon: Package },
  { key: "confirmed", label: "Order Confirmed",    sub: "Your order is being prepared",       icon: CheckCircle },
  { key: "shipped",   label: "Shipped",            sub: "Your order is on the way",           icon: Truck },
  { key: "delivered", label: "Delivered",          sub: "Order delivered successfully",       icon: CheckCircle },
];

const STATUS_STEP: Record<string, number> = {
  pending: 0, confirmed: 1, shipped: 2, delivered: 3, cancelled: -1,
};

function StatusTimeline({ status }: { status: string }) {
  const currentStep = STATUS_STEP[status] ?? 0;
  if (status === "cancelled") {
    return (
      <div className="flex flex-col items-center py-8 gap-3">
        <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
          <XCircle className="w-7 h-7 text-red-500" />
        </div>
        <p className="text-base font-bold text-red-500">Order Cancelled</p>
        <p className="text-xs text-gray-400 text-center">This order has been cancelled. Contact us if you need help.</p>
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
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${done ? "bg-dark-green" : "bg-gray-100"}`}>
                {done ? <Icon className="w-4 h-4 text-white" /> : <Icon className="w-4 h-4 text-gray-300" />}
              </div>
              {i < ORDER_STEPS.length - 1 && (
                <div className={`w-0.5 h-8 mt-1 ${i < currentStep ? "bg-dark-green" : "bg-gray-100"}`} />
              )}
            </div>
            <div className="pb-8">
              <p className={`text-sm font-semibold ${done ? "text-gray-800" : "text-gray-300"}`}>{step.label}</p>
              <p className={`text-xs mt-0.5 ${active ? "text-dark-green font-medium" : done ? "text-gray-400" : "text-gray-200"}`}>{step.sub}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TrackingModal({ orderId, awbCode, orderStatus, onClose }: {
  orderId: number;
  awbCode?: string | null;
  orderStatus: string;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(!!awbCode);
  const [events, setEvents] = useState<TrackingEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!awbCode) return;
    fetch(`${BASE}/api/orders/${orderId}/tracking`)
      .then((r) => r.json())
      .then((data) => {
        const raw = data?.tracking;
        if (!raw) { setEvents([]); return; }
        const arr: TrackingEvent[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.data)
          ? raw.data
          : Array.isArray(raw?.ShipmentData?.[0]?.Shipment?.Activities)
          ? raw.ShipmentData[0].Shipment.Activities
          : [];
        setEvents(arr);
      })
      .catch(() => setError("Could not fetch tracking details"))
      .finally(() => setLoading(false));
  }, [orderId, awbCode]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 25 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md p-6 max-h-[85vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-lg font-bold text-dark-green">Track Order #{orderId}</h3>
            {awbCode ? (
              <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                <MapPinned className="w-3 h-3" /> AWB: {awbCode}
              </p>
            ) : (
              <p className="text-xs text-gray-400 mt-0.5">Shipment not yet dispatched</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* No AWB → show static status timeline */}
        {!awbCode && <StatusTimeline status={orderStatus} />}

        {/* AWB exists → show live Fship tracking */}
        {awbCode && (
          loading ? (
            <div className="flex flex-col items-center py-12 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
              <p className="text-sm text-gray-400">Fetching live tracking…</p>
            </div>
          ) : error ? (
            <>
              <p className="text-xs text-red-500 mb-4">{error}</p>
              <StatusTimeline status={orderStatus} />
            </>
          ) : events.length === 0 ? (
            <>
              <StatusTimeline status={orderStatus} />
              <p className="text-xs text-gray-400 text-center mt-2">Live courier updates will appear here once the shipment moves.</p>
            </>
          ) : (
            <div className="relative">
              <div className="absolute left-3.5 top-2 bottom-2 w-0.5 bg-amber-100" />
              <div className="space-y-4">
                {events.map((ev, i) => {
                  const activity = ev.Activity ?? ev.activity ?? ev.status ?? ev.description ?? JSON.stringify(ev);
                  const date = ev.Date ?? ev.date ?? ev.timestamp ?? "";
                  const time = ev.Time ?? ev.time ?? "";
                  const loc = ev.location ?? ev.Location ?? ev.city ?? "";
                  return (
                    <div key={i} className="flex gap-4 relative">
                      <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center z-10 ${i === 0 ? "bg-dark-green" : "bg-amber-100"}`}>
                        {i === 0 ? <Truck className="w-3.5 h-3.5 text-white" /> : <CheckCircle className="w-3.5 h-3.5 text-amber-500" />}
                      </div>
                      <div className="bg-amber-50 rounded-2xl px-4 py-3 flex-1">
                        <p className={`text-sm font-semibold ${i === 0 ? "text-dark-green" : "text-gray-700"}`}>{String(activity)}</p>
                        {loc && <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1"><MapPin className="w-3 h-3" />{String(loc)}</p>}
                        {(date || time) && (
                          <p className="text-xs text-gray-400 mt-1">{String(date)}{date && time ? " · " : ""}{String(time)}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}

        {awbCode && (
          <a
            href={`https://fship.in/tracking?awb=${awbCode}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex items-center justify-center gap-2 w-full py-3 rounded-2xl border-2 border-dark-green text-dark-green font-bold text-sm hover:bg-dark-green hover:text-white transition-all"
          >
            <ExternalLink className="w-4 h-4" /> View on Fship
          </a>
        )}
      </motion.div>
    </motion.div>
  );
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending:   { label: "Pending",   color: "bg-amber-100 text-amber-700 border-amber-200",    icon: Clock },
  confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-700 border-blue-200",       icon: CheckCircle },
  shipped:   { label: "Shipped",   color: "bg-purple-100 text-purple-700 border-purple-200", icon: Truck },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-700 border-green-200",    icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200",          icon: XCircle },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${cfg.color}`}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}

function OrderCard({ order, onReorder }: { order: Order; onReorder: (o: Order) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [showTracking, setShowTracking] = useState(false);
  const canTrack = order.status !== "cancelled";
  const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-amber-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
    >
      {/* Header row */}
      <div
        className="flex items-center justify-between px-5 py-4 cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <div className="font-bold text-gray-800 text-sm">Order #{order.id}</div>
            <div className="text-xs text-gray-400">{date} · {order.items.length} item{order.items.length !== 1 ? "s" : ""}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="font-bold text-dark-green text-sm">₹{order.total.toLocaleString()}</div>
            <StatusBadge status={order.status} />
          </div>
          <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? "rotate-90" : ""}`} />
        </div>
      </div>

      {/* Mobile status */}
      <div className="sm:hidden px-5 pb-3 flex items-center justify-between">
        <StatusBadge status={order.status} />
        <span className="font-bold text-dark-green">₹{order.total.toLocaleString()}</span>
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="border-t border-amber-50 px-5 py-4 space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center text-base">🫙</div>
                    <div>
                      <div className="font-medium text-gray-800 leading-tight">{item.productName}</div>
                      {item.weight && <div className="text-xs text-gray-400">{item.weight}</div>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-700">₹{item.price * item.quantity}</div>
                    <div className="text-xs text-gray-400">Qty: {item.quantity}</div>
                  </div>
                </div>
              ))}

              <div className="border-t border-amber-50 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-gray-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {order.shippingAddress && `${order.shippingAddress}, `}{order.city} {order.pincode}
                </div>
                <div className="flex items-center gap-2">
                  {canTrack && (
                    <motion.button
                      whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={(e) => { e.stopPropagation(); setShowTracking(true); }}
                      className="flex items-center gap-1.5 bg-purple-600 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-purple-700 transition-colors"
                    >
                      <Truck className="w-3 h-3" /> Track
                    </motion.button>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    onClick={(e) => { e.stopPropagation(); onReorder(order); }}
                    className="flex items-center gap-1.5 bg-dark-green text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-green-800 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" /> Reorder
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTracking && (
          <TrackingModal
            orderId={order.id}
            awbCode={order.awbCode}
            orderStatus={order.status}
            onClose={() => setShowTracking(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function UserAccount() {
  const { user, isLoggedIn, setUser, updateUser, logout } = useUser();
  const { addItem } = useCart();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    address: user?.address ?? "",
    city: user?.city ?? "",
    state: user?.state ?? "",
    pincode: user?.pincode ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);

  // ── Login flow state ──
  const [loginStep, setLoginStep] = useState<"phone" | "otp">("phone");
  const [loginPhone, setLoginPhone] = useState("");
  const [loginOtp, setLoginOtp] = useState(["", "", "", "", "", ""]);
  const [loginLoading, setLoginLoading] = useState(false);
  const [testOtp, setTestOtp] = useState<string | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isLoggedIn) fetchOrders();
  }, [isLoggedIn]);

  useEffect(() => {
    setProfileForm({
      name: user?.name ?? "",
      email: user?.email ?? "",
      address: user?.address ?? "",
      city: user?.city ?? "",
      state: user?.state ?? "",
      pincode: user?.pincode ?? "",
    });
  }, [user]);

  const fetchOrders = async () => {
    setOrdersLoading(true);
    try {
      const r = await fetch(`${BASE}/api/orders`);
      const all: Order[] = await r.json();
      const mine = all.filter((o) => o.customerPhone === user?.phone);
      setOrders(mine.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch {
      toast.error("Could not load orders");
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleReorder = (order: Order) => {
    order.items.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        addItem({
          productId: item.productId,
          productName: item.productName,
          price: item.price,
          weight: item.weight,
        });
      }
    });
    toast.success("Items added to cart!");
    navigate("/cart");
  };

  const handleAddressPincodeChange = async (pin: string) => {
    setProfileForm((f) => ({ ...f, pincode: pin }));
    if (pin.length === 6) {
      setPinLoading(true);
      const result = await lookupPincode(pin);
      setPinLoading(false);
      if (result) {
        setProfileForm((f) => ({ ...f, city: result.city, state: result.state }));
        toast.success("City & state auto-filled from pincode!");
      } else {
        toast.error("Pincode not found. Please enter manually.");
      }
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) { toast.error("Geolocation not supported"); return; }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const result = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        if (result) {
          setProfileForm((f) => ({
            ...f,
            address: result.address || f.address,
            city: result.city || f.city,
            state: result.state || f.state,
            pincode: result.pincode || f.pincode,
          }));
          toast.success("Address auto-filled from your location!");
        } else {
          toast.error("Could not detect address. Please fill manually.");
        }
        setLocationLoading(false);
      },
      () => {
        toast.error("Location access denied. Please fill address manually.");
        setLocationLoading(false);
      }
    );
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 400));
    updateUser({
      name: profileForm.name,
      email: profileForm.email,
      address: profileForm.address,
      city: profileForm.city,
      state: profileForm.state,
      pincode: profileForm.pincode,
    });
    toast.success("Profile saved!");
    setSaving(false);
  };

  const handleLogout = () => {
    logout();
    toast.success("Logged out successfully");
    navigate("/");
  };

  const handleSendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(loginPhone)) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }
    setLoginLoading(true);
    try {
      const r = await fetch(`${BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: loginPhone }),
      });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error || "Failed to send OTP"); return; }
      if (data.testOtp) setTestOtp(data.testOtp);
      setLoginStep("otp");
      toast.success("OTP sent via WhatsApp!");
    } catch {
      toast.error("Could not send OTP. Try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleOtpInput = (val: string, idx: number) => {
    const next = [...loginOtp];
    next[idx] = val.slice(-1);
    setLoginOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (!val && idx > 0) otpRefs.current[idx - 1]?.focus();
  };

  const handleVerifyOtp = async () => {
    const code = loginOtp.join("");
    if (code.length < 6) { toast.error("Enter the 6-digit OTP"); return; }
    setLoginLoading(true);
    try {
      const r = await fetch(`${BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: loginPhone, otp: code }),
      });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error || "OTP verification failed"); return; }
      setUser({ phone: loginPhone, name: "", email: "", address: "", city: "", state: "", pincode: "" });
      setTestOtp(null);
      toast.success("Welcome to Milk Crop!");
    } catch {
      toast.error("Verification failed. Try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  const totalSpent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;
  const initials = (user?.name || user?.phone || "U").slice(0, 2).toUpperCase();

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "orders",    label: "My Orders", icon: ShoppingBag },
    { id: "profile",   label: "Profile",   icon: User },
    { id: "addresses", label: "Address",   icon: MapPin },
  ];

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#fdf8f0] pt-24 pb-20 flex items-start justify-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md mx-4"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-dark-green rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <User className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-black text-dark-green">My Account</h1>
            <p className="text-gray-500 text-sm mt-1">Sign in to view your orders and profile</p>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-amber-100 p-8">
            <AnimatePresence mode="wait">
              {loginStep === "phone" ? (
                <motion.div key="phone" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <h2 className="text-lg font-bold text-gray-800 mb-1">Enter your mobile number</h2>
                  <p className="text-sm text-gray-500 mb-5">We'll send an OTP via WhatsApp to verify</p>

                  <div className="flex gap-2 mb-4">
                    <div className="flex items-center px-3 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 flex-shrink-0">
                      🇮🇳 +91
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
                      placeholder="10-digit mobile number"
                      className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                      autoFocus
                    />
                  </div>

                  <button
                    onClick={handleSendOtp}
                    disabled={loginLoading || loginPhone.length < 10}
                    className="w-full flex items-center justify-center gap-2 bg-dark-green text-white font-bold py-3.5 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-50"
                  >
                    {loginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                    {loginLoading ? "Sending OTP..." : "Send OTP via WhatsApp"}
                  </button>
                </motion.div>
              ) : (
                <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div className="flex items-center gap-3 mb-1">
                    <button onClick={() => { setLoginStep("phone"); setLoginOtp(["","","","","",""]); }} className="text-gray-400 hover:text-gray-600 transition-colors text-sm">← Back</button>
                  </div>
                  <h2 className="text-lg font-bold text-gray-800 mb-1">Enter OTP</h2>
                  <p className="text-sm text-gray-500 mb-5">Sent to <span className="font-semibold text-gray-700">+91 {loginPhone}</span> via WhatsApp</p>

                  {testOtp && (
                    <div className="mb-4 flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-2.5">
                      <ShieldCheck className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      <span className="text-sm text-blue-700">Test OTP: <strong>{testOtp}</strong></span>
                    </div>
                  )}

                  <div className="flex gap-2 justify-center mb-5">
                    {loginOtp.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { otpRefs.current[i] = el; }}
                        type="tel"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpInput(e.target.value, i)}
                        onKeyDown={(e) => { if (e.key === "Backspace" && !digit && i > 0) otpRefs.current[i - 1]?.focus(); }}
                        className="w-11 h-12 text-center text-lg font-bold rounded-xl border-2 border-gray-200 focus:border-yellow-400 focus:outline-none transition-colors"
                        autoFocus={i === 0}
                      />
                    ))}
                  </div>

                  <button
                    onClick={handleVerifyOtp}
                    disabled={loginLoading || loginOtp.join("").length < 6}
                    className="w-full flex items-center justify-center gap-2 bg-dark-green text-white font-bold py-3.5 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-50"
                  >
                    {loginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    {loginLoading ? "Verifying..." : "Verify & Sign In"}
                  </button>

                  <button
                    onClick={() => { setLoginStep("phone"); setLoginOtp(["","","","","",""]); setTestOtp(null); }}
                    className="w-full mt-3 text-sm text-gray-500 hover:text-gray-700 py-2"
                  >
                    Didn't get OTP? Resend
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            By signing in, you agree to our{" "}
            <Link href="/privacy-policy" className="underline hover:text-gray-600">Privacy Policy</Link>
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdf8f0] pt-20 pb-20">
      <div className="container-max px-4 max-w-4xl">

        {/* Profile header card */}
        <motion.div
          initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-dark-green to-green-700 rounded-3xl p-6 mb-6 text-white"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-yellow-400 flex items-center justify-center font-black text-dark-green text-xl shadow-lg flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-xl leading-tight truncate">{user?.name || "Welcome back!"}</div>
              <div className="text-white/70 text-sm flex items-center gap-1 mt-0.5">
                <Phone className="w-3.5 h-3.5" /> +91 {user?.phone}
              </div>
              {user?.email && (
                <div className="text-white/70 text-sm flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" /> {user.email}
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 transition-colors px-3 py-2 rounded-xl text-sm font-semibold"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-3 mt-5">
            {[
              { label: "Total Orders", value: orders.length },
              { label: "Delivered", value: deliveredCount },
              { label: "Total Spent", value: `₹${totalSpent.toLocaleString()}` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white/10 rounded-xl px-3 py-2.5 text-center">
                <div className="font-black text-lg leading-tight">{value}</div>
                <div className="text-white/60 text-xs mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-6 bg-white rounded-2xl p-1.5 border border-amber-100 shadow-sm">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                tab === id
                  ? "bg-dark-green text-white shadow-md"
                  : "text-gray-600 hover:bg-amber-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* ── ORDERS TAB ── */}
        <AnimatePresence mode="wait">
          {tab === "orders" && (
            <motion.div key="orders" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {ordersLoading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full" />
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-amber-100">
                  <ShoppingBag className="w-16 h-16 text-amber-200 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-700 mb-2">No orders yet</h3>
                  <p className="text-gray-400 mb-6">Your order history will appear here once you place your first order.</p>
                  <Link href="/products">
                    <button className="bg-dark-green text-white font-bold px-8 py-3 rounded-full hover:bg-green-800 transition-colors">
                      Shop Now
                    </button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <OrderCard key={order.id} order={order} onReorder={handleReorder} />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── PROFILE TAB ── */}
          {tab === "profile" && (
            <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="bg-white rounded-3xl p-6 border border-amber-100 shadow-sm">
                <h2 className="text-lg font-bold text-dark-green mb-5 flex items-center gap-2">
                  <Edit3 className="w-5 h-5" /> Edit Profile
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { key: "name",  label: "Full Name",  icon: User,  placeholder: "Priya Sharma" },
                    { key: "email", label: "Email",       icon: Mail,  placeholder: "priya@example.com" },
                  ].map(({ key, label, icon: Icon, placeholder }) => (
                    <div key={key}>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
                      <div className="relative">
                        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          value={profileForm[key as keyof typeof profileForm]}
                          onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))}
                          placeholder={placeholder}
                          className="w-full pl-10 pr-4 py-3 border-2 border-amber-200 rounded-xl text-sm focus:outline-none focus:border-dark-green transition-colors"
                        />
                      </div>
                    </div>
                  ))}

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number</label>
                    <div className="flex border-2 border-amber-100 rounded-xl overflow-hidden bg-amber-50">
                      <div className="px-4 py-3 text-gray-500 font-semibold text-sm border-r border-amber-100">+91</div>
                      <input
                        value={user?.phone ?? ""}
                        readOnly
                        className="flex-1 px-4 py-3 text-sm bg-transparent text-gray-400 cursor-not-allowed"
                      />
                      <div className="px-3 flex items-center">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Mobile number cannot be changed (verified via OTP)</p>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="mt-6 flex items-center gap-2 bg-dark-green text-white font-bold px-8 py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-60"
                >
                  {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                  {saving ? "Saving..." : "Save Profile"}
                </motion.button>
              </div>

              {/* Loyalty section */}
              <div className="bg-gradient-to-r from-yellow-400 to-amber-400 rounded-3xl p-6 mt-4 border border-yellow-300">
                <div className="flex items-center gap-3">
                  <Star className="w-8 h-8 text-yellow-700 fill-yellow-700" />
                  <div>
                    <div className="font-black text-gray-900 text-base">Milk Crop Loyalty Member</div>
                    <div className="text-gray-700 text-sm">{deliveredCount} successful order{deliveredCount !== 1 ? "s" : ""} — Thank you for your trust!</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── ADDRESSES TAB ── */}
          {tab === "addresses" && (
            <motion.div key="addresses" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="bg-white rounded-3xl p-6 border border-amber-100 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-bold text-dark-green flex items-center gap-2">
                    <Home className="w-5 h-5" /> Saved Address
                  </h2>
                  <motion.button
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={handleGetLocation}
                    disabled={locationLoading}
                    className="flex items-center gap-1.5 text-sm font-semibold text-dark-green border-2 border-dark-green px-3 py-1.5 rounded-xl hover:bg-dark-green hover:text-white transition-colors disabled:opacity-50"
                  >
                    {locationLoading
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <Navigation className="w-4 h-4" />}
                    {locationLoading ? "Detecting…" : "Use Current Location"}
                  </motion.button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Street Address</label>
                    <textarea
                      value={profileForm.address}
                      onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))}
                      placeholder="House No, Street, Area"
                      rows={2}
                      className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl text-sm focus:outline-none focus:border-dark-green transition-colors resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Pincode</label>
                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        value={profileForm.pincode}
                        onChange={(e) => handleAddressPincodeChange(e.target.value.replace(/\D/g, ""))}
                        placeholder="400001"
                        className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl text-sm focus:outline-none focus:border-dark-green transition-colors pr-10"
                      />
                      {pinLoading && (
                        <Loader2 className="w-4 h-4 animate-spin text-amber-500 absolute right-3 top-1/2 -translate-y-1/2" />
                      )}
                    </div>
                  </div>
                  {[
                    { key: "city",  label: "City",  placeholder: "Mumbai" },
                    { key: "state", label: "State", placeholder: "Maharashtra" },
                  ].map(({ key, label, placeholder }) => (
                    <div key={key}>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
                      <input
                        type="text"
                        value={profileForm[key as keyof typeof profileForm]}
                        onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))}
                        placeholder={placeholder}
                        className="w-full px-4 py-3 border-2 border-amber-200 rounded-xl text-sm focus:outline-none focus:border-dark-green transition-colors"
                      />
                    </div>
                  ))}
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="mt-6 flex items-center gap-2 bg-dark-green text-white font-bold px-8 py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-60"
                >
                  {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                  {saving ? "Saving..." : "Save Address"}
                </motion.button>
              </div>

              {/* Past order addresses */}
              {orders.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-bold text-gray-600 mb-3">Used in past orders</h3>
                  <div className="space-y-2">
                    {[...new Map(orders.map((o) => [o.shippingAddress + o.city, o])).values()].slice(0, 3).map((o, i) => (
                      <div key={i} className="bg-white rounded-xl px-4 py-3 border border-amber-100 flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-gray-600">
                          {o.shippingAddress}, {o.city} — {o.pincode}
                        </div>
                        <button
                          onClick={() => {
                            setProfileForm((f) => ({ ...f, address: o.shippingAddress, city: o.city, pincode: o.pincode }));
                            toast.success("Address filled in!");
                          }}
                          className="ml-auto text-xs text-dark-green font-semibold hover:underline whitespace-nowrap"
                        >
                          Use this
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
