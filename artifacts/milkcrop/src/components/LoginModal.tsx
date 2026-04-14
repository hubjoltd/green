import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Phone, Shield, Loader2, CheckCircle, Star } from "lucide-react";
import { useUser } from "@/context/UserContext";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const DISMISSED_KEY = "mc_login_dismissed";
const DELAY_MS = 3500;

type Step = "phone" | "otp";

export default function LoginModal() {
  const { isLoggedIn, setUser } = useUser();
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [testOtp, setTestOtp] = useState<string | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isLoggedIn) return;
    const dismissed = sessionStorage.getItem(DISMISSED_KEY);
    if (dismissed) return;

    const t = setTimeout(() => setVisible(true), DELAY_MS);
    return () => clearTimeout(t);
  }, [isLoggedIn]);

  useEffect(() => {
    if (resendTimer > 0) {
      const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendTimer]);

  const dismiss = () => {
    sessionStorage.setItem(DISMISSED_KEY, "1");
    setVisible(false);
  };

  const handleSendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(phone)) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }
    setOtpLoading(true);
    try {
      const r = await fetch(`${BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await r.json();
      if (!r.ok) { toast.error(data.error || "Failed to send OTP"); return; }
      if (data.testOtp) setTestOtp(data.testOtp);
      setResendTimer(30);
      setStep("otp");
      toast.success("OTP sent to your WhatsApp!");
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

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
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
      setUser({ phone, name: "", email: "", address: "", city: "", state: "", pincode: "" });
      toast.success("Welcome to Milk Crop!");
      setVisible(false);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setVerifyLoading(false);
    }
  };

  if (isLoggedIn) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[999] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={dismiss}
        >
          <motion.div
            initial={{ y: "100%", scale: 0.95 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: "100%", scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-sm overflow-hidden"
          >
            {/* Top banner */}
            <div className="bg-dark-green px-6 pt-6 pb-8 relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full bg-white/5" />
              <div className="absolute -bottom-4 -left-4 w-20 h-20 rounded-full bg-white/5" />
              <button
                onClick={dismiss}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
              <div className="flex items-center gap-2 mb-3">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                ))}
              </div>
              <h2 className="text-white font-black text-xl leading-snug">
                Sign in to track orders<br />& get exclusive deals
              </h2>
              <p className="text-green-300 text-sm mt-1.5">Quick OTP login via WhatsApp — no password needed</p>
            </div>

            {/* Form area */}
            <div className="px-6 py-6">
              <AnimatePresence mode="wait">
                {step === "phone" && (
                  <motion.div
                    key="phone"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div className="flex items-center gap-3 bg-gray-50 rounded-2xl border border-gray-200 px-4 mb-4 focus-within:border-yellow-400 focus-within:ring-2 focus-within:ring-yellow-100 transition-all">
                      <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-400 text-sm border-r border-gray-200 pr-3 py-3.5">+91</span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                        onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
                        placeholder="Enter mobile number"
                        className="flex-1 bg-transparent py-3.5 text-sm font-medium outline-none text-gray-800 placeholder:text-gray-400"
                        autoFocus
                      />
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSendOtp}
                      disabled={otpLoading || phone.length < 10}
                      className="w-full py-3.5 rounded-2xl bg-dark-green text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 hover:bg-green-800 transition-colors"
                    >
                      {otpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                      {otpLoading ? "Sending OTP…" : "Get OTP on WhatsApp"}
                    </motion.button>

                    <button
                      onClick={dismiss}
                      className="w-full mt-3 py-2.5 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      Continue as guest
                    </button>
                  </motion.div>
                )}

                {step === "otp" && (
                  <motion.div
                    key="otp"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <p className="text-sm text-gray-500 mb-4 text-center">
                      Enter the 6-digit OTP sent to <span className="font-bold text-gray-800">+91 {phone}</span> on WhatsApp
                    </p>

                    {testOtp && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-4 text-center">
                        <p className="text-xs text-amber-700 font-medium">Test OTP: <span className="font-black text-amber-900">{testOtp}</span></p>
                      </div>
                    )}

                    <div className="flex gap-2 justify-center mb-5">
                      {otp.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => { otpRefs.current[idx] = el; }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="w-11 h-12 text-center text-lg font-bold border-2 rounded-xl outline-none transition-all border-gray-200 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 bg-gray-50"
                          autoFocus={idx === 0}
                        />
                      ))}
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleVerifyOtp}
                      disabled={verifyLoading || otp.join("").length < 6}
                      className="w-full py-3.5 rounded-2xl bg-dark-green text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 hover:bg-green-800 transition-colors"
                    >
                      {verifyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                      {verifyLoading ? "Verifying…" : "Verify & Sign In"}
                    </motion.button>

                    <div className="flex items-center justify-between mt-3">
                      <button
                        onClick={() => { setStep("phone"); setOtp(["","","","","",""]); setTestOtp(null); }}
                        className="text-xs text-gray-400 hover:text-gray-600"
                      >
                        Change number
                      </button>
                      <button
                        onClick={resendTimer === 0 ? handleSendOtp : undefined}
                        disabled={resendTimer > 0 || otpLoading}
                        className="text-xs font-semibold text-dark-green disabled:text-gray-400 disabled:cursor-not-allowed"
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
