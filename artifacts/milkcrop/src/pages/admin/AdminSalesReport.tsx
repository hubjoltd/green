import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import {
  Download, TrendingUp, ShoppingBag, IndianRupee, CreditCard, Truck,
  ChevronLeft, ChevronRight, RefreshCw, Printer, FileSpreadsheet,
  Users, Calendar, BarChart2, CalendarDays, CalendarRange,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import * as XLSX from "xlsx";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "quarter", label: "Quarter" },
  { value: "year", label: "This Year" },
];

const TABS = [
  { id: "overview",   label: "Overview",      icon: BarChart2 },
  { id: "daywise",    label: "Day Wise",       icon: CalendarDays },
  { id: "monthly",    label: "Monthly",        icon: Calendar },
  { id: "yearly",     label: "Yearly",         icon: CalendarRange },
  { id: "customers",  label: "Top Customers",  icon: Users },
];

const PIE_COLORS = ["#facc15", "#4ade80", "#60a5fa", "#f87171", "#a78bfa"];

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

function formatCurrency(val: number) {
  return `₹${val.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}
function formatMonth(m: string) {
  const [y, mo] = m.split("-");
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function SummaryCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: "yellow" | "blue" | "green" | "purple" }) {
  const colors = {
    yellow: "text-yellow-400 bg-yellow-400/10",
    blue: "text-blue-400 bg-blue-400/10",
    green: "text-green-400 bg-green-400/10",
    purple: "text-purple-400 bg-purple-400/10",
  };
  return (
    <div className="bg-green-900 rounded-2xl p-4 border border-green-700">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>{icon}</div>
      <div className="text-green-400 text-xs font-semibold uppercase tracking-wide mb-1">{label}</div>
      <div className="text-white font-black text-xl">{value}</div>
    </div>
  );
}

function OrdersTable({ orders, pagination, page, limit, onPageChange, onLimitChange }: {
  orders: any[]; pagination: any; page: number; limit: number;
  onPageChange: (p: number) => void; onLimitChange: (l: number) => void;
}) {
  if (!orders.length) {
    return (
      <div className="bg-green-900 rounded-2xl p-16 text-center border border-green-700">
        <div className="text-green-400 text-sm">No orders found for this period.</div>
      </div>
    );
  }
  return (
    <div className="bg-green-900 rounded-2xl border border-green-700 overflow-hidden">
      <div className="px-5 py-4 border-b border-green-700 flex items-center justify-between">
        <div className="text-white font-bold text-sm">Orders ({pagination?.total ?? orders.length})</div>
        <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))} className="bg-green-800 border border-green-700 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-yellow-400">
          {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} per page</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-green-400 text-xs uppercase tracking-wide border-b border-green-700">
              <th className="px-5 py-3 text-left">#</th>
              <th className="px-5 py-3 text-left">Customer</th>
              <th className="px-5 py-3 text-left">Date</th>
              <th className="px-5 py-3 text-left">Status</th>
              <th className="px-5 py-3 text-left">Payment</th>
              <th className="px-5 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o: any) => (
              <tr key={o.id} className="border-b border-green-800/60 hover:bg-green-800/30 transition-colors">
                <td className="px-5 py-3 text-green-400 text-xs">#{o.id}</td>
                <td className="px-5 py-3">
                  <div className="text-white font-semibold text-sm">{o.customerName}</div>
                  <div className="text-green-400 text-xs">{o.customerPhone}</div>
                </td>
                <td className="px-5 py-3 text-green-200 text-xs">{o.createdAt ? new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" }) : "—"}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_COLORS[o.status] || "bg-gray-100 text-gray-700"}`}>{o.status}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${o.paymentMode === "cod" ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"}`}>
                    {o.paymentMode === "cod" ? "COD" : "Online"}
                  </span>
                </td>
                <td className="px-5 py-3 text-right text-yellow-300 font-black text-sm">{formatCurrency(Number(o.total))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && pagination.pages > 1 && (
        <div className="px-5 py-4 border-t border-green-700 flex items-center justify-between">
          <span className="text-green-400 text-xs">Page {page} of {pagination.pages}</span>
          <div className="flex gap-2">
            <button onClick={() => onPageChange(page - 1)} disabled={page <= 1} className="p-1.5 rounded-lg bg-green-800 text-green-300 disabled:opacity-40 hover:bg-green-700">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => onPageChange(page + 1)} disabled={page >= pagination.pages} className="p-1.5 rounded-lg bg-green-800 text-green-300 disabled:opacity-40 hover:bg-green-700">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminSalesReport() {
  const [location, navigate] = useLocation();
  const urlTab = new URLSearchParams(location.split("?")[1] ?? "").get("tab") ?? "overview";
  const validTabs = TABS.map((t) => t.id);
  const [activeTab, setActiveTab] = useState(validTabs.includes(urlTab) ? urlTab : "overview");

  useEffect(() => {
    const tab = new URLSearchParams(location.split("?")[1] ?? "").get("tab") ?? "overview";
    if (validTabs.includes(tab) && tab !== activeTab) setActiveTab(tab);
  }, [location]);

  const switchTab = (id: string) => { setActiveTab(id); navigate(`/admin/sales?tab=${id}`); };

  const [period, setPeriod] = useState("month");
  const [dayDate, setDayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [topLimit, setTopLimit] = useState(10);
  const [topPeriod, setTopPeriod] = useState("month");

  const overviewQuery = useQuery({
    queryKey: ["sales-overview", period],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/reports/sales?period=${period}&page=1&limit=1`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: activeTab === "overview",
  });

  const daywiseQuery = useQuery({
    queryKey: ["sales-daywise", dayDate, page, limit],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/reports/sales?period=today&date=${dayDate}&page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: activeTab === "daywise",
  });

  const monthlyQuery = useQuery({
    queryKey: ["sales-monthly"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/reports/sales?period=year&page=1&limit=1`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: activeTab === "monthly",
  });

  const yearlyQuery = useQuery({
    queryKey: ["sales-yearly"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/reports/yearly`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: activeTab === "yearly",
  });

  const topQuery = useQuery({
    queryKey: ["top-customers", topPeriod, topLimit],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/reports/top-customers?period=${topPeriod}&limit=${topLimit}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: activeTab === "customers",
  });

  const downloadCSV = useCallback(() => {
    if (activeTab === "daywise") {
      window.open(`${BASE}/api/reports/sales?period=today&date=${dayDate}&download=csv`, "_blank");
    } else {
      window.open(`${BASE}/api/reports/sales?period=${period}&download=csv`, "_blank");
    }
  }, [period, activeTab, dayDate]);

  const downloadExcel = useCallback(() => {
    const data = activeTab === "daywise" ? daywiseQuery.data : overviewQuery.data;
    const orders = data?.orders || [];
    if (!orders.length) return;
    const rows = orders.map((o: any) => ({
      "Order ID": o.id,
      "Date": o.createdAt ? new Date(o.createdAt).toLocaleDateString("en-IN") : "",
      "Customer": o.customerName,
      "Phone": o.customerPhone,
      "City": o.city,
      "Status": o.status,
      "Payment": o.paymentMode === "cod" ? "COD" : "Online",
      "Total (₹)": Number(o.total),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");
    XLSX.writeFile(wb, `sales-${activeTab}-${new Date().toISOString().split("T")[0]}.xlsx`);
  }, [activeTab, daywiseQuery.data, overviewQuery.data]);

  return (
    <>
      <style>{`@media print { body * { visibility: hidden !important; } .print-area, .print-area * { visibility: visible !important; } .print-area { position: fixed; left: 0; top: 0; width: 100%; background: white !important; color: black !important; } .no-print { display: none !important; } }`}</style>

      <div className="p-4 sm:p-6 space-y-5 print-area">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div>
            <h1 className="text-2xl font-black text-white">Sales Report</h1>
            <p className="text-green-300 text-sm mt-0.5">Track revenue, orders and customer trends</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={downloadCSV} className="flex items-center gap-1.5 px-3 py-2 bg-green-800 text-green-200 rounded-xl text-xs font-semibold hover:bg-green-700 transition-colors">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button onClick={downloadExcel} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-600 transition-colors">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 bg-yellow-400 text-gray-900 rounded-xl text-xs font-bold hover:bg-yellow-300 transition-colors">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-green-950/50 p-1 rounded-2xl no-print overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => switchTab(id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === id ? "bg-yellow-400 text-gray-900 shadow" : "text-green-300 hover:bg-green-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ── */}
        {activeTab === "overview" && (
          <OverviewTab data={overviewQuery.data} isLoading={overviewQuery.isLoading} period={period} onPeriodChange={(p) => setPeriod(p)} onRefresh={() => overviewQuery.refetch()} />
        )}

        {/* ── DAY WISE TAB ── */}
        {activeTab === "daywise" && (
          <DayWiseTab
            data={daywiseQuery.data} isLoading={daywiseQuery.isLoading}
            dayDate={dayDate} onDateChange={(d) => { setDayDate(d); setPage(1); }}
            page={page} limit={limit} onPageChange={setPage} onLimitChange={(l) => { setLimit(l); setPage(1); }}
            onRefresh={() => daywiseQuery.refetch()}
          />
        )}

        {/* ── MONTHLY TAB ── */}
        {activeTab === "monthly" && (
          <MonthlyTab data={monthlyQuery.data} isLoading={monthlyQuery.isLoading} onRefresh={() => monthlyQuery.refetch()} />
        )}

        {/* ── YEARLY TAB ── */}
        {activeTab === "yearly" && (
          <YearlyTab data={yearlyQuery.data} isLoading={yearlyQuery.isLoading} onRefresh={() => yearlyQuery.refetch()} />
        )}

        {/* ── TOP CUSTOMERS TAB ── */}
        {activeTab === "customers" && (
          <TopCustomersTab
            data={topQuery.data} isLoading={topQuery.isLoading}
            period={topPeriod} onPeriodChange={setTopPeriod}
            topLimit={topLimit} onLimitChange={setTopLimit}
            onRefresh={() => topQuery.refetch()}
          />
        )}
      </div>
    </>
  );
}

function OverviewTab({ data, isLoading, period, onPeriodChange, onRefresh }: {
  data: any; isLoading: boolean; period: string; onPeriodChange: (p: string) => void; onRefresh: () => void;
}) {
  const summary = data?.summary;
  const trend = data?.trend || [];
  const statusCounts: Record<string, number> = summary?.statusCounts || {};

  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap gap-2 items-center no-print">
        {PERIODS.map((p) => (
          <button key={p.value} onClick={() => onPeriodChange(p.value)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${period === p.value ? "bg-yellow-400 text-gray-900 shadow-md" : "bg-green-800 text-green-200 hover:bg-green-700"}`}>
            {p.label}
          </button>
        ))}
        <button onClick={onRefresh} className="ml-auto flex items-center gap-1.5 px-3 py-2 bg-green-800 text-green-200 rounded-xl text-xs font-semibold hover:bg-green-700">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading ? <Spinner /> : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={<IndianRupee className="w-5 h-5" />} label="Total Revenue" value={formatCurrency(summary?.totalRevenue || 0)} color="yellow" />
            <SummaryCard icon={<ShoppingBag className="w-5 h-5" />} label="Total Orders" value={String(summary?.totalOrders || 0)} color="blue" />
            <SummaryCard icon={<TrendingUp className="w-5 h-5" />} label="Avg Order Value" value={formatCurrency(summary?.avgOrderValue || 0)} color="green" />
            <div className="bg-green-900 rounded-2xl p-4 border border-green-700">
              <div className="text-green-400 text-xs font-semibold uppercase tracking-wide mb-3">Payment Split</div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-green-200 text-sm"><Truck className="w-3.5 h-3.5" /> COD</div>
                  <span className="font-bold text-white text-sm">{summary?.codOrders || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-green-200 text-sm"><CreditCard className="w-3.5 h-3.5" /> Online</div>
                  <span className="font-bold text-white text-sm">{summary?.onlineOrders || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Status breakdown */}
          {pieData.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-green-900 rounded-2xl p-5 border border-green-700">
                <div className="text-white font-bold text-sm mb-4">Orders by Status</div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(statusCounts).map(([status, count]) => (
                    <div key={status} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${STATUS_COLORS[status] || "bg-gray-100 text-gray-800"}`}>
                      <span className="capitalize">{status}</span>
                      <span className="bg-white/40 rounded-full px-1.5 py-0.5">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-green-900 rounded-2xl p-5 border border-green-700">
                <div className="text-white font-bold text-sm mb-2">Status Distribution</div>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                      {pieData.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#14532d", border: "1px solid #166534", borderRadius: 8, color: "#fff", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Revenue trend chart */}
          {trend.length > 0 && (
            <div className="bg-green-900 rounded-2xl p-5 border border-green-700">
              <div className="text-white font-bold text-sm mb-4">Revenue Trend</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#166534" />
                  <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fill: "#86efac", fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} tick={{ fill: "#86efac", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "#14532d", border: "1px solid #166534", borderRadius: 8, color: "#fff" }} formatter={(val: number) => [formatCurrency(val), "Revenue"]} labelFormatter={formatDate} />
                  <Bar dataKey="revenue" fill="#facc15" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {(!summary || summary.totalOrders === 0) && (
            <div className="bg-green-900 rounded-2xl p-16 text-center border border-green-700">
              <div className="text-green-400 text-sm">No orders found for this period.</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DayWiseTab({ data, isLoading, dayDate, onDateChange, page, limit, onPageChange, onLimitChange, onRefresh }: {
  data: any; isLoading: boolean; dayDate: string; onDateChange: (d: string) => void;
  page: number; limit: number; onPageChange: (p: number) => void; onLimitChange: (l: number) => void; onRefresh: () => void;
}) {
  const summary = data?.summary;
  const orders = data?.orders || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      {/* Date picker */}
      <div className="flex items-center gap-3 no-print flex-wrap">
        <label className="text-green-300 text-sm font-semibold">Select Date:</label>
        <input
          type="date"
          value={dayDate}
          onChange={(e) => onDateChange(e.target.value)}
          max={new Date().toISOString().split("T")[0]}
          className="bg-green-800 border border-green-700 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-yellow-400 transition-colors"
        />
        <button onClick={onRefresh} className="flex items-center gap-1.5 px-3 py-2 bg-green-800 text-green-200 rounded-xl text-xs font-semibold hover:bg-green-700">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading ? <Spinner /> : (
        <>
          {/* Day summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={<IndianRupee className="w-5 h-5" />} label="Day Revenue" value={formatCurrency(summary?.totalRevenue || 0)} color="yellow" />
            <SummaryCard icon={<ShoppingBag className="w-5 h-5" />} label="Orders Today" value={String(summary?.totalOrders || 0)} color="blue" />
            <SummaryCard icon={<TrendingUp className="w-5 h-5" />} label="Avg Order" value={formatCurrency(summary?.avgOrderValue || 0)} color="green" />
            <div className="bg-green-900 rounded-2xl p-4 border border-green-700">
              <div className="text-green-400 text-xs font-semibold uppercase tracking-wide mb-3">Payment Split</div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-green-200 text-sm flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> COD</span>
                  <span className="font-bold text-white text-sm">{summary?.codOrders || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-green-200 text-sm flex items-center gap-1"><CreditCard className="w-3.5 h-3.5" /> Online</span>
                  <span className="font-bold text-white text-sm">{summary?.onlineOrders || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Orders table for the day */}
          <OrdersTable orders={orders} pagination={pagination} page={page} limit={limit} onPageChange={onPageChange} onLimitChange={onLimitChange} />
        </>
      )}
    </div>
  );
}

function MonthlyTab({ data, isLoading, onRefresh }: { data: any; isLoading: boolean; onRefresh: () => void }) {
  const summary = data?.summary;
  const monthly: any[] = data?.monthly || [];

  const bestMonth = monthly.length > 0 ? monthly.reduce((a, b) => a.revenue > b.revenue ? a : b) : null;

  return (
    <div className="space-y-5">
      <div className="flex justify-end no-print">
        <button onClick={onRefresh} className="flex items-center gap-1.5 px-3 py-2 bg-green-800 text-green-200 rounded-xl text-xs font-semibold hover:bg-green-700">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading ? <Spinner /> : monthly.length === 0 ? (
        <div className="bg-green-900 rounded-2xl p-16 text-center border border-green-700">
          <div className="text-green-400 text-sm">No monthly data found.</div>
        </div>
      ) : (
        <>
          {/* Monthly summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={<IndianRupee className="w-5 h-5" />} label="Year Revenue" value={formatCurrency(summary?.totalRevenue || 0)} color="yellow" />
            <SummaryCard icon={<ShoppingBag className="w-5 h-5" />} label="Year Orders" value={String(summary?.totalOrders || 0)} color="blue" />
            <SummaryCard icon={<TrendingUp className="w-5 h-5" />} label="Best Month" value={bestMonth ? formatMonth(bestMonth.month) : "—"} color="green" />
            <SummaryCard icon={<CreditCard className="w-5 h-5" />} label="Avg / Month" value={monthly.length > 0 ? formatCurrency((summary?.totalRevenue || 0) / monthly.length) : "₹0"} color="purple" />
          </div>

          {/* Monthly bar chart */}
          <div className="bg-green-900 rounded-2xl p-5 border border-green-700">
            <div className="text-white font-bold text-sm mb-4">Monthly Revenue (This Year)</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthly} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#166534" />
                <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fill: "#86efac", fontSize: 11 }} />
                <YAxis tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} tick={{ fill: "#86efac", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#14532d", border: "1px solid #166534", borderRadius: 8, color: "#fff" }} formatter={(val: number) => [formatCurrency(val), "Revenue"]} labelFormatter={formatMonth} />
                <Bar dataKey="revenue" fill="#facc15" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Monthly breakdown table */}
          <div className="bg-green-900 rounded-2xl border border-green-700 overflow-hidden">
            <div className="px-5 py-4 border-b border-green-700">
              <div className="text-white font-bold text-sm">Monthly Breakdown</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-green-400 text-xs uppercase tracking-wide border-b border-green-700">
                    <th className="px-5 py-3 text-left">Month</th>
                    <th className="px-5 py-3 text-right">Orders</th>
                    <th className="px-5 py-3 text-right">Revenue</th>
                    <th className="px-5 py-3 text-right">Avg Order</th>
                    <th className="px-5 py-3 text-right">% of Year</th>
                  </tr>
                </thead>
                <tbody>
                  {[...monthly].reverse().map((m: any) => {
                    const avg = m.orders > 0 ? m.revenue / m.orders : 0;
                    const pct = (summary?.totalRevenue || 0) > 0 ? ((m.revenue / summary.totalRevenue) * 100).toFixed(1) : "0.0";
                    return (
                      <tr key={m.month} className="border-b border-green-800/60 hover:bg-green-800/30 transition-colors">
                        <td className="px-5 py-3 text-white font-semibold text-sm">{formatMonth(m.month)}</td>
                        <td className="px-5 py-3 text-right text-green-200 text-sm">{m.orders}</td>
                        <td className="px-5 py-3 text-right text-yellow-300 font-bold text-sm">{formatCurrency(m.revenue)}</td>
                        <td className="px-5 py-3 text-right text-green-200 text-sm">{formatCurrency(avg)}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-green-800 rounded-full overflow-hidden">
                              <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-green-300 text-xs w-10 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function YearlyTab({ data, isLoading, onRefresh }: { data: any; isLoading: boolean; onRefresh: () => void }) {
  const yearly: any[] = data?.yearly || [];
  const summary = data?.summary;
  const bestYear = yearly.length > 0 ? yearly.reduce((a, b) => a.revenue > b.revenue ? a : b) : null;

  return (
    <div className="space-y-5">
      <div className="flex justify-end no-print">
        <button onClick={onRefresh} className="flex items-center gap-1.5 px-3 py-2 bg-green-800 text-green-200 rounded-xl text-xs font-semibold hover:bg-green-700">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading ? <Spinner /> : yearly.length === 0 ? (
        <div className="bg-green-900 rounded-2xl p-16 text-center border border-green-700">
          <div className="text-green-400 text-sm">No yearly data found.</div>
        </div>
      ) : (
        <>
          {/* Yearly summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={<IndianRupee className="w-5 h-5" />} label="All Time Revenue" value={formatCurrency(summary?.totalRevenue || 0)} color="yellow" />
            <SummaryCard icon={<ShoppingBag className="w-5 h-5" />} label="All Time Orders" value={String(summary?.totalOrders || 0)} color="blue" />
            <SummaryCard icon={<TrendingUp className="w-5 h-5" />} label="Best Year" value={bestYear?.year || "—"} color="green" />
            <SummaryCard icon={<CreditCard className="w-5 h-5" />} label="Years Active" value={String(yearly.length)} color="purple" />
          </div>

          {/* Yearly bar chart */}
          <div className="bg-green-900 rounded-2xl p-5 border border-green-700">
            <div className="text-white font-bold text-sm mb-4">Year-over-Year Revenue</div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={yearly} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#166534" />
                <XAxis dataKey="year" tick={{ fill: "#86efac", fontSize: 12 }} />
                <YAxis tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} tick={{ fill: "#86efac", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#14532d", border: "1px solid #166534", borderRadius: 8, color: "#fff" }} formatter={(val: number) => [formatCurrency(val), "Revenue"]} />
                <Bar dataKey="revenue" fill="#facc15" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Orders trend */}
          <div className="bg-green-900 rounded-2xl p-5 border border-green-700">
            <div className="text-white font-bold text-sm mb-4">Year-over-Year Orders</div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={yearly} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#166534" />
                <XAxis dataKey="year" tick={{ fill: "#86efac", fontSize: 12 }} />
                <YAxis tick={{ fill: "#86efac", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#14532d", border: "1px solid #166534", borderRadius: 8, color: "#fff" }} />
                <Line type="monotone" dataKey="orders" stroke="#4ade80" strokeWidth={2.5} dot={{ fill: "#4ade80", r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Yearly table */}
          <div className="bg-green-900 rounded-2xl border border-green-700 overflow-hidden">
            <div className="px-5 py-4 border-b border-green-700">
              <div className="text-white font-bold text-sm">Yearly Breakdown</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-green-400 text-xs uppercase tracking-wide border-b border-green-700">
                    <th className="px-5 py-3 text-left">Year</th>
                    <th className="px-5 py-3 text-right">Orders</th>
                    <th className="px-5 py-3 text-right">Revenue</th>
                    <th className="px-5 py-3 text-right">Avg Order</th>
                    <th className="px-5 py-3 text-right">COD</th>
                    <th className="px-5 py-3 text-right">Online</th>
                    <th className="px-5 py-3 text-right">% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[...yearly].reverse().map((y: any) => {
                    const pct = (summary?.totalRevenue || 0) > 0 ? ((y.revenue / summary.totalRevenue) * 100).toFixed(1) : "0.0";
                    const isCurrentYear = y.year === String(new Date().getFullYear());
                    return (
                      <tr key={y.year} className={`border-b border-green-800/60 hover:bg-green-800/30 transition-colors ${isCurrentYear ? "bg-yellow-400/5" : ""}`}>
                        <td className="px-5 py-3">
                          <span className="text-white font-bold text-sm">{y.year}</span>
                          {isCurrentYear && <span className="ml-2 text-xs bg-yellow-400/20 text-yellow-300 px-2 py-0.5 rounded-full font-semibold">Current</span>}
                        </td>
                        <td className="px-5 py-3 text-right text-green-200 text-sm">{y.orders}</td>
                        <td className="px-5 py-3 text-right text-yellow-300 font-black text-sm">{formatCurrency(y.revenue)}</td>
                        <td className="px-5 py-3 text-right text-green-200 text-sm">{formatCurrency(y.avgOrder)}</td>
                        <td className="px-5 py-3 text-right text-orange-300 text-sm">{y.codOrders}</td>
                        <td className="px-5 py-3 text-right text-blue-300 text-sm">{y.onlineOrders}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-green-800 rounded-full overflow-hidden">
                              <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-green-300 text-xs w-10 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function TopCustomersTab({ data, isLoading, period, onPeriodChange, topLimit, onLimitChange, onRefresh }: {
  data: any; isLoading: boolean; period: string; onPeriodChange: (p: string) => void;
  topLimit: number; onLimitChange: (n: number) => void; onRefresh: () => void;
}) {
  const topCustomers: any[] = data?.customers || [];

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 no-print">
        <div className="flex gap-2 flex-wrap">
          {PERIODS.map((p) => (
            <button key={p.value} onClick={() => onPeriodChange(p.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${period === p.value ? "bg-yellow-400 text-gray-900 shadow" : "bg-green-800 text-green-200 hover:bg-green-700"}`}>
              {p.label}
            </button>
          ))}
        </div>
        <select value={topLimit} onChange={(e) => onLimitChange(Number(e.target.value))}
          className="ml-auto bg-green-800 border border-green-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-yellow-400">
          {[5, 10, 20, 50].map((n) => <option key={n} value={n}>Top {n}</option>)}
        </select>
        <button onClick={onRefresh} className="flex items-center gap-1.5 px-3 py-2 bg-green-800 text-green-200 rounded-xl text-xs font-semibold hover:bg-green-700">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {isLoading ? <Spinner /> : topCustomers.length === 0 ? (
        <div className="bg-green-900 rounded-2xl p-16 text-center border border-green-700">
          <div className="text-green-400 text-sm">No customers found for this period.</div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={<Users className="w-5 h-5" />} label="Unique Customers" value={String(topCustomers.length)} color="blue" />
            <SummaryCard icon={<IndianRupee className="w-5 h-5" />} label="Top Spender" value={formatCurrency(topCustomers[0]?.totalSpend || 0)} color="yellow" />
            <SummaryCard icon={<ShoppingBag className="w-5 h-5" />} label="Most Orders" value={String(Math.max(...topCustomers.map((c: any) => c.orderCount)))} color="green" />
            <SummaryCard icon={<TrendingUp className="w-5 h-5" />} label="Avg Spend" value={formatCurrency(topCustomers.reduce((s: number, c: any) => s + c.totalSpend, 0) / topCustomers.length)} color="purple" />
          </div>

          <div className="bg-green-900 rounded-2xl border border-green-700 overflow-hidden">
            <div className="px-5 py-4 border-b border-green-700">
              <div className="text-white font-bold text-sm">Top {topLimit} Customers by Revenue</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-green-400 text-xs uppercase tracking-wide border-b border-green-700">
                    <th className="px-5 py-3 text-left">#</th>
                    <th className="px-5 py-3 text-left">Customer</th>
                    <th className="px-5 py-3 text-left">City</th>
                    <th className="px-5 py-3 text-right">Orders</th>
                    <th className="px-5 py-3 text-right">Avg Order</th>
                    <th className="px-5 py-3 text-right">Total Spent</th>
                  </tr>
                </thead>
                <tbody>
                  {topCustomers.map((c: any, i: number) => (
                    <tr key={c.phone} className="border-b border-green-800/60 hover:bg-green-800/30 transition-colors">
                      <td className="px-5 py-3">
                        {i < 3 ? (
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${i === 0 ? "bg-yellow-400 text-gray-900" : i === 1 ? "bg-gray-300 text-gray-900" : "bg-amber-600 text-white"}`}>{i + 1}</span>
                        ) : <span className="text-green-400 text-xs font-bold">{i + 1}</span>}
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-white font-semibold text-sm">{c.name}</div>
                        <div className="text-green-400 text-xs">{c.phone}</div>
                      </td>
                      <td className="px-5 py-3 text-green-200 text-xs">{c.city}</td>
                      <td className="px-5 py-3 text-right text-white font-bold text-sm">{c.orderCount}</td>
                      <td className="px-5 py-3 text-right text-green-200 text-sm">{formatCurrency(c.avgOrder)}</td>
                      <td className="px-5 py-3 text-right text-yellow-300 font-black text-sm">{formatCurrency(c.totalSpend)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 border-4 border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
    </div>
  );
}
