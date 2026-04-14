import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trash2, ShoppingBag, ArrowLeft, CheckCircle, User, UserCheck,
  Phone, Shield, MapPin, Navigation, Loader2, ChevronRight, X,
} from "lucide-react";
import { Link } from "wouter";
import { useCart } from "@/context/CartContext";
import { useUser } from "@/context/UserContext";
import { useCreateOrder } from "@workspace/api-client-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type Step = "cart" | "auth-choice" | "otp-phone" | "otp-verify" | "checkout" | "success";
type PaymentMethod = "cod" | "online";

function playOrderSuccessSound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.15);
      gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + i * 0.15 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.4);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.45);
    });
  } catch {}
}

async function lookupPincode(pin: string) {
  try {
    const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    const data = await r.json();
    if (data?.[0]?.Status === "Success" && data[0].PostOffice?.length > 0) {
      const po = data[0].PostOffice[0];
      return { city: po.District, state: po.State, country: "India" };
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
      country: a.country || "India",
    };
  } catch {}
  return null;
}

export default function Cart() {
  const { items, removeItem, updateQuantity, clearCart, totalPrice } = useCart();
  const { user, setUser, updateUser } = useUser();
  const [step, setStep] = useState<Step>("cart");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [testOtp, setTestOtp] = useState<string | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [isGuest, setIsGuest] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("online");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponResult, setCouponResult] = useState<{
    valid: boolean; error?: string; title?: string; offerType?: string; discountAmount?: number;
    discountPercent?: number; productName?: string | null;
    giftProductId?: number | null; giftProductName?: string | null;
    giftProductImageUrl?: string | null;
    giftVariantSize?: string | null; giftQuantity?: number;
    minQuantity?: number;
  } | null>(null);
  type AutoGift = {
    offerId: number; title: string; productId: number | null; minQuantity: number;
    requiredVariantSize: string | null;
    giftProductId: number | null; giftProductName: string | null;
    giftProductImageUrl: string | null; giftVariantSize: string | null; giftQuantity: number;
  };
  const [autoGifts, setAutoGifts] = useState<AutoGift[]>([]);
  const [form, setForm] = useState({
    customerName: "", customerEmail: "", customerPhone: "",
    shippingAddress: "", city: "", state: "", pincode: "", country: "India",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const createOrder = useCreateOrder();

  useEffect(() => {
    if (step === "success") {
      playOrderSuccessSound();
      toast.success("Order placed successfully!", {
        description: "We will confirm your order shortly via email and WhatsApp.",
        duration: 6000,
      });
    }
  }, [step]);

  useEffect(() => {
    if (resendTimer > 0) {
      const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendTimer]);

  useEffect(() => {
    if (phone) setForm((f) => ({ ...f, customerPhone: phone }));
  }, [phone]);

  useEffect(() => {
    if (user) {
      setPhone(user.phone);
      setForm((f) => ({
        ...f,
        customerPhone: user.phone,
        customerName: f.customerName || user.name,
        customerEmail: f.customerEmail || user.email,
        shippingAddress: f.shippingAddress || user.address,
        city: f.city || user.city,
        state: f.state || user.state,
        pincode: f.pincode || user.pincode,
      }));
    }
  }, [user]);

  const cartItemsKey = useMemo(
    () => items.map((i) => `${i.productId}:${i.quantity}`).join(","),
    [items]
  );

  // Auto-apply free gift offers (no coupon code required) — smart: picks best offer per trigger product
  useEffect(() => {
    if (items.length === 0) { setAutoGifts([]); return; }
    const ctrl = new AbortController();
    fetch(`${BASE}/api/offers/auto-gift`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data: { found: boolean; offers?: AutoGift[] }) => {
        if (!data.found || !data.offers?.length) { setAutoGifts([]); return; }

        // Group offers by trigger productId
        const byProduct = new Map<number | null, AutoGift[]>();
        for (const offer of data.offers) {
          const key = offer.productId != null ? Number(offer.productId) : null;
          if (!byProduct.has(key)) byProduct.set(key, []);
          byProduct.get(key)!.push(offer);
        }

        // For each trigger product, pick the best qualifying offer (highest minQty satisfied)
        const selected: AutoGift[] = [];
        for (const [productId, productOffers] of byProduct) {
          const sorted = [...productOffers].sort((a, b) => b.minQuantity - a.minQuantity);
          const best = sorted.find((o) => {
            const qualifying = items.filter((i) => {
              if (productId != null && Number(i.productId) !== productId) return false;
              if (o.requiredVariantSize && i.weight !== o.requiredVariantSize) return false;
              return true;
            });
            const cartQty = qualifying.reduce((s, i) => s + i.quantity, 0);
            return cartQty >= o.minQuantity;
          });
          if (best) selected.push(best);
        }
        setAutoGifts(selected);
      })
      .catch((err) => { if ((err as Error).name !== "AbortError") setAutoGifts([]); });
    return () => ctrl.abort();
  }, [cartItemsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(phone)) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }
    setOtpLoading(true);
    try {
      const cartTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const r = await fetch(`${BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          cartItems: items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            price: item.price,
            weight: item.weight,
          })),
          cartTotal,
        }),
      });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error || "Failed to send OTP"); return; }
      if (data.testOtp) setTestOtp(data.testOtp);
      setResendTimer(30);
      setStep("otp-verify");
      toast.success("OTP sent via WhatsApp!");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleOtpChange = (idx: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (!val && idx > 0) otpRefs.current[idx - 1]?.focus();
  };

  const handleVerifyOtp = async () => {
    const code = otp.join("");
    if (code.length < 6) { toast.error("Enter the 6-digit OTP"); return; }
    setVerifyLoading(true);
    try {
      const r = await fetch(`${BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: code }),
      });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error || "OTP verification failed"); return; }
      toast.success("Phone verified!");
      setUser({ phone, name: user?.name ?? "", email: user?.email ?? "", address: user?.address ?? "", city: user?.city ?? "", state: user?.state ?? "", pincode: user?.pincode ?? "" });
      setStep("checkout");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setVerifyLoading(false);
    }
  };

  const handlePincodeChange = async (pin: string) => {
    setForm((f) => ({ ...f, pincode: pin }));
    if (pin.length === 6) {
      setPinLoading(true);
      const result = await lookupPincode(pin);
      if (result) {
        setForm((f) => ({ ...f, city: result.city, state: result.state, country: result.country }));
        toast.success("Location auto-filled from pincode!");
      } else {
        toast.error("Pincode not found. Please enter manually.");
      }
      setPinLoading(false);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) { toast.error("Geolocation not supported"); return; }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const result = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        if (result) {
          setForm((f) => ({
            ...f,
            shippingAddress: result.address || f.shippingAddress,
            city: result.city || f.city,
            state: result.state || f.state,
            pincode: result.pincode || f.pincode,
            country: result.country || f.country,
          }));
          toast.success("Address auto-filled from your location!");
        } else {
          toast.error("Could not detect your address. Please fill manually.");
        }
        setLocationLoading(false);
      },
      () => {
        toast.error("Location access denied. Please fill address manually.");
        setLocationLoading(false);
      }
    );
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.customerName.trim()) e.customerName = "Name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail)) e.customerEmail = "Enter a valid email address";
    if (!/^[6-9]\d{9}$/.test(form.customerPhone)) e.customerPhone = "Enter valid 10-digit Indian mobile number";
    if (!form.shippingAddress.trim()) e.shippingAddress = "Address is required";
    if (!form.city.trim()) e.city = "City is required";
    if (form.pincode.length < 6) e.pincode = "Valid pincode required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildOrderItems = () => {
    const base = items.map((i) => ({ productId: i.productId, quantity: i.quantity, weight: i.weight, price: i.price }));
    // Add all auto-applied free gift items
    for (const gift of autoGifts) {
      if (gift.giftProductId) {
        base.push({
          productId: gift.giftProductId,
          quantity: gift.giftQuantity,
          weight: gift.giftVariantSize ?? "",
          price: 0,
        });
      }
    }
    // Also add any manually-applied coupon gift
    if (couponResult?.valid && couponResult.offerType === "gift" && couponResult.giftProductId) {
      base.push({
        productId: couponResult.giftProductId,
        quantity: couponResult.giftQuantity ?? 1,
        weight: couponResult.giftVariantSize ?? "",
        price: 0,
      });
    }
    return base;
  };

  const placeOrderCOD = () => {
    createOrder.mutate(
      {
        data: {
          ...form,
          items: buildOrderItems(),
          ...(discount > 0 ? { discountAmount: discount } : {}),
          paymentMode: "cod",
        } as Parameters<typeof createOrder.mutate>[0]["data"],
      },
      {
        onSuccess: () => {
          clearCart();
          setStep("success");
          updateUser({
            name: form.customerName,
            email: form.customerEmail,
            address: form.shippingAddress,
            city: form.city,
            state: form.state,
            pincode: form.pincode,
          });
        },
        onError: () => toast.error("Failed to place order. Please try again."),
      }
    );
  };

  const handleCheckout = async () => {
    if (!validate()) return;
    if (paymentMethod === "cod") {
      placeOrderCOD();
      return;
    }

    // Online payment via Easebuzz
    setPaymentLoading(true);
    try {
      const total = Math.max(0, totalPrice - discount) + shippingCost;
      const txnid = `MC${Date.now()}`;
      const productinfo = items.map((i) => i.productName).join(", ").slice(0, 100);

      // Step 1: Create order with pending_payment status before redirecting to payment gateway
      const orderRes = await fetch(`${BASE}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: buildOrderItems(),
          ...(discount > 0 ? { discountAmount: discount } : {}),
          paymentMode: "online",
          txnid,
        }),
      });
      if (!orderRes.ok) {
        toast.error("Could not create order. Please try again.");
        setPaymentLoading(false);
        return;
      }
      clearCart();

      // Step 2: Initiate Easebuzz payment
      const res = await fetch(`${BASE}/api/payment/initiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txnid,
          amount: total,
          productinfo,
          firstname: form.customerName,
          email: form.customerEmail || "noreply@milkcrop.in",
          phone: form.customerPhone,
          address: form.shippingAddress,
          city: form.city,
          state: form.state,
          zipcode: form.pincode,
          baseUrl: window.location.origin,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Payment gateway not available. Please use Cash on Delivery.");
        setPaymentLoading(false);
        return;
      }

      // Redirect to Easebuzz hosted payment page
      if (data.redirect_url) {
        window.location.href = data.redirect_url;
        return;
      }

      toast.error("Payment gateway returned unexpected response. Please use Cash on Delivery.");
      setPaymentMethod("cod");
    } catch {
      toast.error("Payment initiation failed. Please try Cash on Delivery.");
      setPaymentMethod("cod");
    } finally {
      setPaymentLoading(false);
    }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponResult(null);
    try {
      const r = await fetch(`${BASE}/api/offers/apply-coupon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim(),
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, price: i.price })),
        }),
      });
      const data = await r.json();
      setCouponResult(data);
      if (data.valid) {
        if (data.offerType === "bogo") toast.success(`Buy 1 Get 1 Free applied! You save ₹${data.discountAmount}`);
        else if (data.offerType === "gift") toast.success(`🎀 Gift unlocked! ${data.giftProductName ?? "Free gift"}${data.giftVariantSize ? ` ${data.giftVariantSize}` : ""} added to your order.`);
        else toast.success(`Coupon applied! You save ₹${data.discountAmount}`);
      }
      else toast.error(data.error || "Invalid coupon");
    } catch {
      toast.error("Could not apply coupon. Try again.");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => { setCouponCode(""); setCouponResult(null); };

  const discount = couponResult?.valid ? (couponResult.discountAmount ?? 0) : 0;
  const shippingCost = paymentMethod === "cod" ? 99 : 0;

  if (step === "success") {
    return (
      <div className="min-h-screen bg-amber-50 pt-24 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl p-12 shadow-xl text-center max-w-md w-full border border-amber-100"
        >
          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
            className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle className="w-12 h-12 text-green-600" />
          </motion.div>
          <h2 className="text-3xl font-bold text-dark-green mb-3">Order Placed!</h2>
          <p className="text-gray-600 mb-8">Thank you for your order. We will confirm it shortly via WhatsApp.</p>
          <Link href="/products">
            <button className="bg-dark-green text-white font-bold px-8 py-4 rounded-full hover:bg-green-800 transition-colors w-full">
              Continue Shopping
            </button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-amber-50 pt-24 pb-20">
      <div className="container-max px-4 max-w-5xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => {
              if (step === "cart") window.history.back();
              else if (step === "auth-choice") setStep("cart");
              else if (step === "otp-phone") setStep("auth-choice");
              else if (step === "otp-verify") setStep("otp-phone");
              else if (step === "checkout") setStep("auth-choice");
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-dark-green transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Back</span>
          </button>
          <h1 className="text-3xl font-bold text-dark-green">
            {step === "cart" ? "Your Cart"
              : step === "auth-choice" ? "Continue As"
              : step === "otp-phone" ? "Verify Mobile"
              : step === "otp-verify" ? "Enter OTP"
              : "Checkout"}
          </h1>
        </div>

        {/* ── CART STEP ── */}
        {step === "cart" && (
          items.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-amber-100">
              <ShoppingBag className="w-16 h-16 text-amber-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-dark-green mb-2">Your cart is empty</h2>
              <p className="text-gray-500 mb-8">Add some pure ghee to get started!</p>
              <Link href="/products">
                <button className="bg-dark-green text-white font-bold px-8 py-4 rounded-full hover:bg-green-800 transition-colors">
                  Shop Now
                </button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
            {/* FREE SHIPPING BANNER */}
            <div className="bg-dark-green rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🚚</span>
                <div>
                  <div className="text-yellow-300 font-black text-lg sm:text-xl leading-tight">FREE SHIPPING ON PREPAID ORDERS</div>
                  <div className="text-green-200 text-xs mt-0.5">Pay online via UPI / Card / NetBanking — No delivery charges!</div>
                </div>
              </div>
              <div className="bg-yellow-400 text-gray-900 font-black text-sm px-4 py-2 rounded-xl whitespace-nowrap shadow">
                COD: ₹99 shipping
              </div>
            </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-4">
                {items.map((item, i) => (
                  <motion.div
                    key={`${item.productId}-${item.weight}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-white rounded-2xl p-3 sm:p-5 flex items-center gap-3 sm:gap-4 shadow-sm border border-amber-100"
                  >
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-amber-50 flex-shrink-0">
                      {item.imageUrl
                        ? <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-2xl">🫙</div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 text-sm truncate">{item.productName}</div>
                      {item.weight && <div className="text-xs text-gray-500">{item.weight}</div>}
                      <div className="text-dark-green font-bold text-sm mt-0.5">
                        ₹{item.price} <span className="hidden sm:inline text-gray-400 font-normal">× {item.quantity} = ₹{item.price * item.quantity}</span>
                      </div>
                    </div>
                    <div className="flex items-center border-2 border-amber-200 rounded-xl overflow-hidden flex-shrink-0">
                      <button onClick={() => updateQuantity(item.productId, item.weight, item.quantity - 1)} className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center hover:bg-amber-100 font-bold text-base">−</button>
                      <span className="w-7 sm:w-8 text-center font-bold text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.productId, item.weight, item.quantity + 1)} className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center hover:bg-amber-100 font-bold text-base">+</button>
                    </div>
                    <div className="font-bold text-dark-green w-14 sm:w-16 text-right text-sm hidden sm:block">₹{item.price * item.quantity}</div>
                    <button onClick={() => removeItem(item.productId, item.weight)} className="text-red-400 hover:text-red-600 flex-shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}

                {/* Free gift item cards — one per auto-applied offer */}
                {autoGifts.map((gift) => gift.giftProductName && (
                  <motion.div
                    key={gift.offerId}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white rounded-2xl p-3 sm:p-5 flex items-center gap-3 sm:gap-4 shadow-sm border border-pink-200 ring-1 ring-pink-100"
                  >
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-pink-50 flex-shrink-0 relative">
                      {gift.giftProductImageUrl
                        ? <img src={gift.giftProductImageUrl} alt={gift.giftProductName!} className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-2xl">🫙</div>}
                      <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none">FREE</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-black text-pink-600 uppercase tracking-wider mb-0.5 whitespace-nowrap">🎀 Free Gift</div>
                      <div className="font-semibold text-gray-900 text-sm truncate">{gift.giftProductName}</div>
                      {gift.giftVariantSize && <div className="text-xs text-gray-500">{gift.giftVariantSize}</div>}
                      <div className="text-pink-600 font-bold mt-0.5 text-sm">₹0 — FREE</div>
                    </div>
                    <div className="flex items-center border-2 border-pink-200 rounded-xl overflow-hidden opacity-40 pointer-events-none flex-shrink-0">
                      <span className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center font-bold">−</span>
                      <span className="w-7 sm:w-8 text-center font-bold text-sm">{gift.giftQuantity}</span>
                      <span className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center font-bold">+</span>
                    </div>
                    <div className="w-4 sm:w-6 flex-shrink-0" />
                  </motion.div>
                ))}
              </div>

              <div className="lg:col-span-1">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100 sticky top-24">
                  <h3 className="font-bold text-dark-green text-lg mb-5">Order Summary</h3>
                  <div className="space-y-3 mb-5">
                    {items.map((item) => (
                      <div key={`${item.productId}-${item.weight}`} className="flex justify-between text-sm">
                        <span className="text-gray-600 truncate flex-1 pr-2">{item.productName} x{item.quantity}</span>
                        <span className="font-semibold">₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                    {autoGifts.map((gift) => gift.giftProductName && (
                      <div key={gift.offerId} className="flex justify-between text-sm bg-pink-50 border border-pink-200 rounded-xl px-3 py-2">
                        <span className="text-pink-700 font-semibold truncate flex-1 pr-2">
                          🎀 {gift.giftProductName}{gift.giftVariantSize ? ` ${gift.giftVariantSize}` : ""} x{gift.giftQuantity} <span className="text-xs font-bold">(FREE GIFT)</span>
                        </span>
                        <span className="font-bold text-pink-600">₹0</span>
                      </div>
                    ))}
                    <div className="border-t border-amber-100 pt-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="font-semibold">₹{totalPrice}</span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span className="flex items-center gap-1">🎟 {couponResult?.title}</span>
                          <span className="font-semibold">-₹{discount}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Shipping</span>
                        <span className={shippingCost === 0 ? "text-green-600 font-semibold" : "font-semibold"}>
                          {shippingCost === 0 ? "FREE" : `₹${shippingCost}`}
                        </span>
                      </div>
                    </div>
                    <div className="border-t border-amber-100 pt-3 flex justify-between">
                      <span className="font-bold text-dark-green">Total</span>
                      <span className="font-bold text-dark-green text-xl">₹{Math.max(0, totalPrice - discount) + shippingCost}</span>
                    </div>
                  </div>

                  {/* Free gifts banner — auto-applied, no coupon needed */}
                  {autoGifts.length > 0 && (
                    <div className="mb-4 space-y-2">
                      {autoGifts.map((gift) => (
                        <div key={gift.offerId} className="flex items-center gap-3 bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-200 rounded-2xl px-4 py-3 shadow-sm">
                          <span className="text-2xl flex-shrink-0">🎀</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-black text-pink-700 uppercase tracking-wider">Free Gift Included!</div>
                            <div className="text-sm font-semibold text-pink-800 truncate">
                              {gift.giftProductName ?? "Free Gift"}
                              {gift.giftVariantSize ? ` · ${gift.giftVariantSize}` : ""} added free
                            </div>
                          </div>
                          <div className="bg-pink-500 text-white text-xs font-black px-2.5 py-1 rounded-full flex-shrink-0">FREE</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => setStep("auth-choice")}
                    className="w-full bg-dark-green text-white font-bold py-4 rounded-2xl hover:bg-green-800 transition-colors shadow-lg flex items-center justify-center gap-2"
                  >
                    Proceed to Checkout <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            </div>
          )
        )}

        {/* ── AUTH CHOICE STEP ── */}
        <AnimatePresence mode="wait">
          {step === "auth-choice" && (
            <motion.div
              key="auth-choice"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-amber-100">
                <h2 className="text-xl font-bold text-dark-green mb-2 text-center">How would you like to proceed?</h2>
                <p className="text-gray-500 text-sm text-center mb-8">Login for faster checkout & order tracking</p>

                <div className="space-y-4">
                  {user ? (
                    <motion.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => { setIsGuest(false); setStep("checkout"); }}
                      className="w-full bg-dark-green text-white rounded-2xl p-5 flex items-center gap-4 shadow-md hover:bg-green-800 transition-colors text-left"
                    >
                      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="font-bold text-base">{user.name || `+91 ${user.phone}`}</div>
                        <div className="text-white/70 text-xs mt-0.5">Verified • Continue with saved details</div>
                      </div>
                      <ChevronRight className="w-5 h-5 ml-auto text-white/60" />
                    </motion.button>
                  ) : (
                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={() => { setIsGuest(false); setStep("otp-phone"); }}
                    className="w-full bg-dark-green text-white rounded-2xl p-5 flex items-center gap-4 shadow-md hover:bg-green-800 transition-colors text-left"
                  >
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <UserCheck className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="font-bold text-base">Login / Sign Up</div>
                      <div className="text-white/70 text-xs mt-0.5">Verify with WhatsApp OTP • Track your orders</div>
                    </div>
                    <ChevronRight className="w-5 h-5 ml-auto text-white/60" />
                  </motion.button>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={() => { setIsGuest(true); setStep("checkout"); }}
                    className="w-full bg-amber-50 border-2 border-amber-200 rounded-2xl p-5 flex items-center gap-4 hover:border-dark-green transition-colors text-left"
                  >
                    <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 text-amber-700" />
                    </div>
                    <div>
                      <div className="font-bold text-base text-gray-800">Continue as Guest</div>
                      <div className="text-gray-400 text-xs mt-0.5">No login required • Fill details manually</div>
                    </div>
                    <ChevronRight className="w-5 h-5 ml-auto text-gray-300" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── OTP PHONE STEP ── */}
          {step === "otp-phone" && (
            <motion.div
              key="otp-phone"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-amber-100">
                <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Phone className="w-8 h-8 text-dark-green" />
                </div>
                <h2 className="text-xl font-bold text-dark-green mb-2 text-center">Enter Mobile Number</h2>
                <p className="text-gray-500 text-sm text-center mb-6">We'll send a 6-digit OTP to your WhatsApp</p>

                <div className="flex border-2 border-amber-200 rounded-xl overflow-hidden focus-within:border-dark-green transition-colors mb-6">
                  <div className="px-4 py-3 bg-amber-50 border-r border-amber-200 font-semibold text-gray-700 flex items-center">+91</div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="98765 43210"
                    className="flex-1 px-4 py-3 text-sm focus:outline-none bg-white"
                    onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
                    autoFocus
                  />
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleSendOtp}
                  disabled={otpLoading || phone.length < 10}
                  className="w-full bg-dark-green text-white font-bold py-4 rounded-2xl hover:bg-green-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {otpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
                  {otpLoading ? "Sending..." : "Send OTP via WhatsApp"}
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ── OTP VERIFY STEP ── */}
          {step === "otp-verify" && (
            <motion.div
              key="otp-verify"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-amber-100">
                <div className="w-16 h-16 bg-yellow-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Shield className="w-8 h-8 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green mb-2 text-center">Verify OTP</h2>
                <p className="text-gray-500 text-sm text-center mb-1">OTP sent to WhatsApp: +91 {phone}</p>
                {testOtp && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 text-center text-sm text-amber-700 font-semibold mb-4">
                    Test Mode — Your OTP: {testOtp}
                  </div>
                )}

                <div className="flex gap-2 justify-center mb-6 mt-4">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => { otpRefs.current[idx] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !digit && idx > 0) otpRefs.current[idx - 1]?.focus();
                        if (e.key === "Enter") handleVerifyOtp();
                      }}
                      className="w-12 h-14 text-center text-2xl font-bold border-2 border-amber-200 rounded-xl focus:border-dark-green focus:outline-none transition-colors bg-amber-50 focus:bg-white"
                    />
                  ))}
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleVerifyOtp}
                  disabled={verifyLoading || otp.join("").length < 6}
                  className="w-full bg-dark-green text-white font-bold py-4 rounded-2xl hover:bg-green-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mb-4"
                >
                  {verifyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                  {verifyLoading ? "Verifying..." : "Verify OTP"}
                </motion.button>

                <div className="text-center">
                  {resendTimer > 0 ? (
                    <span className="text-sm text-gray-400">Resend in {resendTimer}s</span>
                  ) : (
                    <button onClick={() => setStep("otp-phone")} className="text-sm text-dark-green font-semibold hover:underline">
                      Resend OTP
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── CHECKOUT STEP ── */}
          {step === "checkout" && (
            <motion.div
              key="checkout"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-3xl p-8 shadow-sm border border-amber-100">
                    <h2 className="text-xl font-bold text-dark-green mb-6">Shipping Details</h2>

                    {/* Auto-fill location button */}
                    <button
                      onClick={handleGetLocation}
                      disabled={locationLoading}
                      className="w-full mb-6 flex items-center justify-center gap-2 border-2 border-dashed border-dark-green text-dark-green font-semibold py-3 rounded-xl hover:bg-green-50 transition-colors disabled:opacity-50"
                    >
                      {locationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                      {locationLoading ? "Detecting location..." : "Use Current Location"}
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Full Name */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          value={form.customerName}
                          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                          placeholder="Priya Sharma"
                          className={`w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-dark-green transition-colors ${errors.customerName ? "border-red-400" : "border-amber-200"}`}
                        />
                        {errors.customerName && <div className="text-red-500 text-xs mt-1">{errors.customerName}</div>}
                      </div>

                      {/* Phone — numeric only, 10 digits, +91 prefix */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number</label>
                        <div className={`flex rounded-xl border-2 overflow-hidden transition-colors ${errors.customerPhone ? "border-red-400" : "border-amber-200"} focus-within:border-dark-green`}>
                          <span className="flex items-center px-3 bg-gray-50 text-sm font-semibold text-gray-600 border-r border-amber-200 flex-shrink-0 select-none">
                            🇮🇳 +91
                          </span>
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={form.customerPhone}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                              setForm({ ...form, customerPhone: digits });
                              if (errors.customerPhone) setErrors({ ...errors, customerPhone: "" });
                            }}
                            placeholder="98765 43210"
                            className="flex-1 px-3 py-3 text-sm focus:outline-none bg-white"
                          />
                        </div>
                        {errors.customerPhone && <div className="text-red-500 text-xs mt-1">{errors.customerPhone}</div>}
                      </div>

                      {/* Email */}
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                        <input
                          type="email"
                          inputMode="email"
                          value={form.customerEmail}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\s/g, "");
                            setForm({ ...form, customerEmail: val });
                            if (errors.customerEmail) setErrors({ ...errors, customerEmail: "" });
                          }}
                          placeholder="priya@example.com"
                          className={`w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-dark-green transition-colors ${errors.customerEmail ? "border-red-400" : "border-amber-200"}`}
                        />
                        {errors.customerEmail && <div className="text-red-500 text-xs mt-1">{errors.customerEmail}</div>}
                      </div>

                      {/* Shipping Address */}
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Shipping Address</label>
                        <textarea
                          value={form.shippingAddress}
                          onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                          placeholder="House No, Street, Area"
                          rows={2}
                          className={`w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-dark-green resize-none transition-colors ${errors.shippingAddress ? "border-red-400" : "border-amber-200"}`}
                        />
                        {errors.shippingAddress && <div className="text-red-500 text-xs mt-1">{errors.shippingAddress}</div>}
                      </div>

                      {/* Pincode */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Pincode</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={form.pincode}
                            onChange={(e) => handlePincodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="400001"
                            className={`w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-dark-green transition-colors pr-10 ${errors.pincode ? "border-red-400" : "border-amber-200"}`}
                          />
                          {pinLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-gray-400" />}
                          {!pinLoading && form.pincode.length === 6 && <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />}
                        </div>
                        {errors.pincode && <div className="text-red-500 text-xs mt-1">{errors.pincode}</div>}
                      </div>

                      {/* City */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
                        <input
                          type="text"
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          placeholder="Mumbai"
                          className={`w-full px-4 py-3 rounded-xl border-2 text-sm focus:outline-none focus:border-dark-green transition-colors ${errors.city ? "border-red-400" : "border-amber-200"}`}
                        />
                        {errors.city && <div className="text-red-500 text-xs mt-1">{errors.city}</div>}
                      </div>

                      {/* State */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">State</label>
                        <input
                          type="text"
                          value={form.state}
                          onChange={(e) => setForm({ ...form, state: e.target.value })}
                          placeholder="Maharashtra"
                          className="w-full px-4 py-3 rounded-xl border-2 border-amber-200 text-sm focus:outline-none focus:border-dark-green transition-colors"
                        />
                      </div>

                      {/* Country */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Country</label>
                        <input
                          type="text"
                          value={form.country}
                          readOnly
                          className="w-full px-4 py-3 rounded-xl border-2 border-amber-100 text-sm bg-amber-50 text-gray-500 cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="lg:col-span-1">
                  <div className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100 sticky top-24">
                    <h3 className="font-bold text-dark-green text-lg mb-4">Order Summary</h3>
                    <div className="space-y-2 mb-4">
                      {items.map((item) => (
                        <div key={`${item.productId}-${item.weight}`} className="flex justify-between text-sm">
                          <span className="text-gray-600 truncate flex-1 pr-2">{item.productName} x{item.quantity}</span>
                          <span className="font-semibold">₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                      {autoGifts.map((gift) => gift.giftProductName && (
                        <div key={gift.offerId} className="flex justify-between text-sm bg-pink-50 border border-pink-200 rounded-xl px-3 py-2">
                          <span className="text-pink-700 font-semibold truncate flex-1 pr-2">
                            🎀 {gift.giftProductName}{gift.giftVariantSize ? ` ${gift.giftVariantSize}` : ""} x{gift.giftQuantity} <span className="text-xs font-bold">(FREE GIFT)</span>
                          </span>
                          <span className="font-bold text-pink-600">₹0</span>
                        </div>
                      ))}
                      <div className="border-t border-amber-100 pt-2 space-y-1">
                        {discount > 0 && (
                          <div className="flex justify-between text-sm text-green-600">
                            <span className="flex items-center gap-1">🎟 {couponResult?.title}</span>
                            <span className="font-semibold">-₹{discount}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Shipping</span>
                          <span className={shippingCost === 0 ? "text-green-600 font-semibold" : "font-semibold"}>
                            {shippingCost === 0 ? "FREE" : `₹${shippingCost}`}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-dark-green">
                          <span>Total</span>
                          <span className="text-xl">₹{Math.max(0, totalPrice - discount) + shippingCost}</span>
                        </div>
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-2">
                      <div className="text-sm font-bold text-gray-700 mb-1">Payment Method</div>

                      {/* Online Payment */}
                      <button
                        onClick={() => setPaymentMethod("online")}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                          paymentMethod === "online" ? "border-dark-green bg-green-50" : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <span className="text-xl">🔒</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className={`font-semibold text-sm ${paymentMethod === "online" ? "text-dark-green" : "text-gray-800"}`}>Pay Online</div>
                            <span className="text-[10px] font-black bg-green-600 text-white px-2 py-0.5 rounded-full leading-none tracking-wide">🚚 FREE SHIPPING</span>
                          </div>
                          <div className="text-xs text-gray-500">UPI, Card, NetBanking via Easebuzz</div>
                        </div>
                        <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${paymentMethod === "online" ? "border-dark-green bg-dark-green" : "border-gray-300"}`}>
                          {paymentMethod === "online" && <div className="w-full h-full rounded-full bg-white scale-50" />}
                        </div>
                      </button>

                      {/* COD */}
                      <button
                        onClick={() => setPaymentMethod("cod")}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                          paymentMethod === "cod" ? "border-dark-green bg-green-50" : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <span className="text-xl">💵</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className={`font-semibold text-sm ${paymentMethod === "cod" ? "text-dark-green" : "text-gray-800"}`}>Cash on Delivery</div>
                            <span className="text-[10px] font-semibold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full leading-none">+₹99 shipping</span>
                          </div>
                          <div className="text-xs text-gray-500">Pay when your order arrives</div>
                        </div>
                        <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${paymentMethod === "cod" ? "border-dark-green bg-dark-green" : "border-gray-300"}`}>
                          {paymentMethod === "cod" && <div className="w-full h-full rounded-full bg-white scale-50" />}
                        </div>
                      </button>
                    </div>

                    <button
                      onClick={handleCheckout}
                      disabled={createOrder.isPending || paymentLoading}
                      className="w-full bg-yellow-400 text-gray-900 font-bold py-4 rounded-2xl hover:bg-yellow-300 transition-colors shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {(createOrder.isPending || paymentLoading) ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      {createOrder.isPending ? "Placing Order..."
                        : paymentLoading ? "Redirecting to payment..."
                        : paymentMethod === "online" ? "Proceed to Pay"
                        : "Place Order (COD)"}
                    </button>
                    <p className="text-xs text-gray-400 text-center mt-3">Secure checkout • No hidden charges</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
