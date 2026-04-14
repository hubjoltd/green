import { useState } from "react";
import { Leaf, Eye, EyeOff, Lock, User } from "lucide-react";
import { motion } from "framer-motion";
import { setDefaultHeader } from "@workspace/api-client-react";

export const ADMIN_AUTH_KEY = "milkcrop_admin_auth";
export const ADMIN_ROLE_KEY = "milkcrop_admin_role";
export const ADMIN_USER_KEY = "milkcrop_admin_user";

export function isAdminAuthenticated() {
  return localStorage.getItem(ADMIN_AUTH_KEY) === "true";
}

export function getAdminRole(): string {
  return localStorage.getItem(ADMIN_ROLE_KEY) || "staff";
}

export function getAdminUsername(): string {
  return localStorage.getItem(ADMIN_USER_KEY) || "";
}

export function adminLogout() {
  localStorage.removeItem(ADMIN_AUTH_KEY);
  localStorage.removeItem(ADMIN_ROLE_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
  setDefaultHeader("x-admin-user", null);
}

export function initAdminHeaders() {
  const username = localStorage.getItem(ADMIN_USER_KEY);
  if (username) setDefaultHeader("x-admin-user", username);
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Incorrect username or password.");
      } else {
        localStorage.setItem(ADMIN_AUTH_KEY, "true");
        localStorage.setItem(ADMIN_ROLE_KEY, data.role);
        localStorage.setItem(ADMIN_USER_KEY, data.username);
        setDefaultHeader("x-admin-user", data.username);
        onSuccess();
      }
    } catch {
      setError("Could not connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-green flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-yellow-400 flex items-center justify-center mb-4 shadow-xl">
            <Leaf className="w-8 h-8 text-dark-green" />
          </div>
          <div className="text-white font-black text-2xl leading-none">Milk Crop</div>
          <div className="text-yellow-400 text-xs tracking-widest font-semibold mt-1">ADMIN PANEL</div>
        </div>

        <div className="bg-green-900 border border-green-700 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-white font-bold text-xl mb-6 text-center">Sign in to continue</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  className="w-full bg-green-800 border border-green-700 text-white placeholder-green-500 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-yellow-400 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full bg-green-800 border border-green-700 text-white placeholder-green-500 rounded-xl py-3 pl-10 pr-10 text-sm focus:outline-none focus:border-yellow-400 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 hover:text-green-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/20 border border-red-400/40 text-red-300 text-sm rounded-xl px-4 py-2.5 text-center"
              >
                {error}
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-black py-3.5 rounded-xl text-sm transition-colors shadow-lg disabled:opacity-70 mt-2"
            >
              {loading ? "Signing in..." : "Sign In"}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
