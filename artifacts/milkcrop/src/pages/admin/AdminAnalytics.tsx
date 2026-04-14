import { useState, useEffect } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend,
} from "recharts";
import {
  Eye, Users, ShoppingCart, TrendingUp, ArrowUpRight, AlertCircle,
  RefreshCw, Loader2, Globe, Package,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface CartSessionItem {
  id: number;
  phone: string;
  customerName?: string | null;
  cartTotal?: number | null;
  cartItems?: unknown;
  status: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface AnalyticsData {
  visits: { today: number; week: number; month: number };
  uniqueVisitors: { week: number; month: number };
  visitsByDay: { date: string; visits: number; unique: number }[];
  topPages: { path: string; visits: number }[];
  abandonedCarts: {
    count: number;
    value: number;
    orders: { id: number; customerName: string; customerPhone: string; total: number; status: string; createdAt: string }[];
  };
  cartSessions?: CartSessionItem[];
  orders: { week: number; month: number };
  conversionRate: { week: string; month: string };
}

function StatCard({
  label, value, sub, icon: Icon, color, accent,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ElementType; color: string; accent: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${accent}`} />
        </div>
        <ArrowUpRight className="w-4 h-4 text-gray-300" />
      </div>
      <div className="text-2xl font-black text-gray-900 mb-0.5">{value}</div>
      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  );
}

function formatPath(path: string) {
  const map: Record<string, string> = {
    "/": "Home",
    "/products": "Products",
    "/cart": "Cart",
    "/account": "My Account",
    "/track-order": "Track Order",
    "/lab-reports": "Lab Reports",
    "/shipping-policy": "Shipping Policy",
    "/refund-policy": "Refund Policy",
    "/privacy-policy": "Privacy Policy",
  };
  return map[path] ?? path;
}

function maskPhone(phone: string) {
  if (phone.length >= 6) return "•".repeat(phone.length - 4) + phone.slice(-4);
  return phone;
}

export default function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<"week" | "month">("week");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${BASE}/api/admin/analytics`);
      if (!r.ok) throw new Error("Failed to load");
      setData(await r.json());
    } catch {
      setError("Could not load analytics data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const chartData = data?.visitsByDay.slice(range === "week" ? -7 : -30) ?? [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-400" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-red-500 font-semibold mb-4">{error}</p>
        <button onClick={load} className="px-4 py-2 bg-dark-green text-white rounded-xl font-bold text-sm">Retry</button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-400 mt-0.5">Visits, visitor behaviour & abandoned carts</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-100 rounded-xl p-1">
            {(["week", "month"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  range === r ? "bg-white shadow text-gray-900" : "text-gray-400"
                }`}
              >
                {r === "week" ? "7 Days" : "30 Days"}
              </button>
            ))}
          </div>
          <button
            onClick={load}
            className="p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Visits"
          value={range === "week" ? data.visits.week.toLocaleString() : data.visits.month.toLocaleString()}
          sub={`Today: ${data.visits.today}`}
          icon={Eye}
          color="bg-blue-50"
          accent="text-blue-600"
        />
        <StatCard
          label="Unique Visitors"
          value={range === "week" ? data.uniqueVisitors.week.toLocaleString() : data.uniqueVisitors.month.toLocaleString()}
          sub={`${range === "week" ? "7" : "30"} day window`}
          icon={Users}
          color="bg-purple-50"
          accent="text-purple-600"
        />
        <StatCard
          label="Orders Placed"
          value={range === "week" ? data.orders.week : data.orders.month}
          sub={`Conv: ${range === "week" ? data.conversionRate.week : data.conversionRate.month}%`}
          icon={Package}
          color="bg-green-50"
          accent="text-green-600"
        />
        <StatCard
          label="Abandoned Carts"
          value={data.abandonedCarts.count}
          sub={`₹${Number(data.abandonedCarts.value).toLocaleString()} lost`}
          icon={ShoppingCart}
          color="bg-red-50"
          accent="text-red-500"
        />
      </div>

      {/* Visits chart */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-gray-800 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-500" /> Visits Over Time
          </h2>
          <span className="text-xs text-gray-400">{range === "week" ? "Last 7 days" : "Last 30 days"}</span>
        </div>
        {chartData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-gray-300">
            <Globe className="w-8 h-8 mr-2" /> No visit data yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorUnique" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                tickFormatter={(d) => {
                  const dt = new Date(d);
                  return `${dt.getDate()}/${dt.getMonth() + 1}`;
                }}
              />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.1)", fontSize: 12 }}
                formatter={(val, name) => [val, name === "visits" ? "Page Views" : "Unique Visitors"]}
                labelFormatter={(label) => new Date(label).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              />
              <Legend formatter={(val) => val === "visits" ? "Page Views" : "Unique Visitors"} iconType="circle" iconSize={8} />
              <Area type="monotone" dataKey="visits" stroke="#3b82f6" strokeWidth={2} fill="url(#colorVisits)" dot={false} />
              <Area type="monotone" dataKey="unique" stroke="#8b5cf6" strokeWidth={2} fill="url(#colorUnique)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top pages */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-green-500" /> Top Pages <span className="text-xs text-gray-400 font-normal ml-1">(7 days)</span>
          </h2>
          {data.topPages.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">No page data yet</p>
          ) : (
            <div className="space-y-2">
              {data.topPages.map((page, i) => {
                const max = data.topPages[0]?.visits ?? 1;
                const pct = Math.round((page.visits / max) * 100);
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-5 text-right font-bold">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-gray-700 truncate">{formatPath(page.path)}</span>
                        <span className="text-xs text-gray-400 ml-2 flex-shrink-0">{page.visits.toLocaleString()}</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Abandoned carts */}
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-1 flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-red-500" /> Abandoned Carts
          </h2>
          <p className="text-xs text-gray-400 mb-4">Users who started payment but didn't complete</p>
          {data.abandonedCarts.orders.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No abandoned carts</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {data.abandonedCarts.orders.map((order) => (
                <div key={order.id} className="flex items-center justify-between bg-red-50 rounded-xl px-3 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-gray-800">{order.customerName || "—"}</p>
                    <p className="text-xs text-gray-400">{order.customerPhone} · #{order.id}</p>
                    <p className="text-[10px] text-gray-300 mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-red-600">₹{Number(order.total).toLocaleString()}</p>
                    <span className="text-[10px] bg-red-100 text-red-600 font-bold px-2 py-0.5 rounded-full">Abandoned</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {data.abandonedCarts.count > 0 && (
            <div className="mt-3 bg-red-50 rounded-xl px-4 py-2.5 flex justify-between items-center">
              <span className="text-xs font-bold text-red-600">{data.abandonedCarts.count} total</span>
              <span className="text-xs font-black text-red-700">₹{Number(data.abandonedCarts.value).toLocaleString()} lost</span>
            </div>
          )}
        </div>

        {/* OTP-Stage Cart Sessions */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-bold text-gray-800">OTP-Stage Carts</h2>
          </div>
          <p className="text-xs text-gray-400 mb-4">Users who entered their phone for OTP but didn't complete order</p>
          {!data.cartSessions || data.cartSessions.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No OTP-stage carts yet</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {data.cartSessions.map((session) => {
                const items = Array.isArray(session.cartItems) ? session.cartItems as { productName?: string; quantity?: number; weight?: string }[] : [];
                const statusColor = session.status === "converted" ? "bg-green-100 text-green-700" : session.status === "abandoned" ? "bg-red-100 text-red-600" : "bg-orange-100 text-orange-700";
                const statusLabel = session.status === "converted" ? "Converted" : session.status === "abandoned" ? "Abandoned" : "Active";
                return (
                  <div key={session.id} className="flex items-start justify-between bg-orange-50 rounded-xl px-3 py-2.5 gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800">{session.customerName || "—"}</p>
                      <p className="text-xs text-gray-600 font-mono">{session.phone}</p>
                      {items.length > 0 && (
                        <p className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[180px]">
                          {items.map((it) => `${it.productName ?? "?"} ×${it.quantity ?? 1}${it.weight ? ` (${it.weight})` : ""}`).join(", ")}
                        </p>
                      )}
                      {session.updatedAt && (
                        <p className="text-[10px] text-gray-300 mt-0.5">
                          {new Date(session.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      {session.cartTotal != null && (
                        <p className="text-sm font-black text-orange-600">₹{Number(session.cartTotal).toLocaleString()}</p>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColor}`}>{statusLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {data.cartSessions && data.cartSessions.length > 0 && (
            <div className="mt-3 bg-orange-50 rounded-xl px-4 py-2.5 flex justify-between items-center">
              <span className="text-xs font-bold text-orange-600">{data.cartSessions.filter((s) => s.status === "active").length} active</span>
              <span className="text-xs font-bold text-gray-500">{data.cartSessions.filter((s) => s.status === "converted").length} converted · {data.cartSessions.filter((s) => s.status === "abandoned").length} abandoned</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
