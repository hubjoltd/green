import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Search, RefreshCw, Filter, X, ChevronDown, Package, User, ShieldCheck, ArrowLeftRight } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type AuditEvent = {
  id: string;
  source: "user_mgmt" | "order";
  action: string;
  activity: string;
  performedBy: string;
  target: string;
  details: string | null;
  createdAt: string;
};

const SOURCE_LABELS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  user_mgmt: { label: "User Mgmt", icon: ShieldCheck, color: "bg-purple-100 text-purple-700" },
  order:      { label: "Order",    icon: Package,     color: "bg-blue-100 text-blue-700" },
};

const ACTION_CONFIG: Record<string, { label: string; color: string; dot: string }> = {
  create:        { label: "Create User",    color: "text-green-700",  dot: "bg-green-500" },
  update:        { label: "Update User",    color: "text-blue-700",   dot: "bg-blue-500" },
  deactivate:    { label: "Deactivate",     color: "text-orange-700", dot: "bg-orange-500" },
  delete:        { label: "Delete User",    color: "text-red-700",    dot: "bg-red-500" },
  order_placed:  { label: "Order Placed",   color: "text-green-700",  dot: "bg-green-400" },
  status_change: { label: "Status Change",  color: "text-indigo-700", dot: "bg-indigo-500" },
};

const ALL_ACTIONS = Object.entries(ACTION_CONFIG).map(([key, v]) => ({ value: key, label: v.label }));

function Select({ value, onChange, options, placeholder }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full bg-white border border-gray-200 rounded-lg px-3 py-2 pr-8 text-sm text-gray-700 focus:outline-none focus:border-blue-400 cursor-pointer"
      >
        <option value="all">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
    </div>
  );
}

export default function AdminAuditLogs() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [applied, setApplied] = useState({ from: "", to: "", source: "all", action: "all", user: "" });
  const [viewMode, setViewMode] = useState<"list" | "date" | "user">("list");

  const queryStr = useMemo(() => {
    const p = new URLSearchParams();
    if (applied.from) p.set("from", applied.from);
    if (applied.to) p.set("to", applied.to);
    if (applied.source !== "all") p.set("source", applied.source);
    if (applied.action !== "all") p.set("action", applied.action);
    if (applied.user) p.set("user", applied.user);
    return p.toString();
  }, [applied]);

  const { data: logs = [], isLoading, refetch, isFetching } = useQuery<AuditEvent[]>({
    queryKey: ["admin-audit", queryStr],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/admin/audit${queryStr ? "?" + queryStr : ""}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    staleTime: 30000,
  });

  const handleApply = () => {
    setApplied({ from: fromDate, to: toDate, source: sourceFilter, action: actionFilter, user: userSearch });
  };

  const handleReset = () => {
    setFromDate(""); setToDate(""); setSourceFilter("all"); setActionFilter("all"); setUserSearch("");
    setApplied({ from: "", to: "", source: "all", action: "all", user: "" });
  };

  const hasFilters = applied.from || applied.to || applied.source !== "all" || applied.action !== "all" || applied.user;

  // Group by date for "Date" view
  const groupedByDate = useMemo(() => {
    const map = new Map<string, AuditEvent[]>();
    for (const e of logs) {
      const d = new Date(e.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(e);
    }
    return map;
  }, [logs]);

  // Group by user for "User" view
  const groupedByUser = useMemo(() => {
    const map = new Map<string, AuditEvent[]>();
    for (const e of logs) {
      const u = e.performedBy;
      if (!map.has(u)) map.set(u, []);
      map.get(u)!.push(e);
    }
    return map;
  }, [logs]);

  const uniqueUsers = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((e) => set.add(e.performedBy));
    return Array.from(set);
  }, [logs]);

  function EventRow({ event }: { event: AuditEvent }) {
    const src = SOURCE_LABELS[event.source] ?? SOURCE_LABELS.order;
    const SrcIcon = src.icon;
    const act = ACTION_CONFIG[event.action] ?? { label: event.action, color: "text-gray-700", dot: "bg-gray-400" };
    return (
      <tr className="hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
        <td className="px-5 py-3.5 text-xs text-gray-600 whitespace-nowrap">
          <div className="font-medium text-gray-800">
            {new Date(event.createdAt).toLocaleString("en-IN", {
              day: "2-digit", month: "short", year: "numeric",
              hour: "2-digit", minute: "2-digit",
            })}
          </div>
        </td>
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 uppercase flex-shrink-0">
              {event.performedBy.charAt(0)}
            </div>
            <span className="text-sm font-semibold text-gray-900">{event.performedBy}</span>
          </div>
        </td>
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${act.dot}`} />
            <span className={`text-sm font-semibold ${act.color}`}>{event.activity}</span>
          </div>
          {event.details && event.details !== event.activity && (
            <div className="text-xs text-gray-400 mt-0.5 ml-3.5">{event.details}</div>
          )}
        </td>
        <td className="px-5 py-3.5">
          <div className="text-sm text-gray-700">{event.target}</div>
        </td>
        <td className="px-5 py-3.5">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${src.color}`}>
            <SrcIcon className="w-3 h-3" />
            {src.label}
          </span>
        </td>
      </tr>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Audit Logs</h1>
          <p className="text-green-300 text-sm mt-1">Full history of all admin and order actions</p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-bold text-gray-700">Filters</span>
          {hasFilters && (
            <button
              onClick={handleReset}
              className="ml-auto flex items-center gap-1 text-xs text-gray-500 hover:text-red-500 transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Date From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Date To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Source</label>
            <Select
              value={sourceFilter}
              onChange={setSourceFilter}
              options={[{ value: "user_mgmt", label: "User Management" }, { value: "order", label: "Orders" }]}
              placeholder="All Sources"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">Action</label>
            <Select
              value={actionFilter}
              onChange={setActionFilter}
              options={ALL_ACTIONS}
              placeholder="All Actions"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">User</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user..."
                className="w-full border border-gray-200 rounded-lg pl-8 pr-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-blue-400"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleApply}
              className="w-full py-2 px-4 bg-dark-green hover:bg-green-800 text-white rounded-lg text-sm font-bold transition-colors"
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      {/* View Toggle + Stats */}
      <div className="flex items-center justify-between">
        <div className="text-white/70 text-sm">
          {isLoading ? "Loading…" : `${logs.length} event${logs.length !== 1 ? "s" : ""} found`}
        </div>
        <div className="flex items-center bg-white/10 rounded-xl p-1 gap-1">
          {(["list", "date", "user"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors capitalize ${
                viewMode === m ? "bg-white text-dark-green shadow-sm" : "text-white/60 hover:text-white"
              }`}
            >
              {m === "list" ? "List" : m === "date" ? "By Date" : "By User"}
            </button>
          ))}
        </div>
      </div>

      {/* Table / Grouped View */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-green-200 border-t-dark-green rounded-full animate-spin" />
            <span className="text-gray-400 text-sm">Loading audit logs…</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
            <ClipboardList className="w-10 h-10 text-gray-200" />
            <p className="text-sm font-medium">No audit events found</p>
            {hasFilters && <p className="text-xs">Try adjusting your filters</p>}
          </div>
        ) : viewMode === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">Date & Time</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">User</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">Activity</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">Target</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">Source</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((event) => <EventRow key={event.id} event={event} />)}
              </tbody>
            </table>
          </div>
        ) : viewMode === "date" ? (
          <div className="divide-y divide-gray-100">
            {Array.from(groupedByDate.entries()).map(([date, events]) => (
              <div key={date}>
                <div className="flex items-center gap-2 px-5 py-3 bg-gray-50 sticky top-0">
                  <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">{date}</span>
                  <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">{events.length}</span>
                </div>
                <table className="w-full min-w-[700px]">
                  <tbody>
                    {events.map((event) => <EventRow key={event.id} event={event} />)}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {Array.from(groupedByUser.entries()).map(([user, events]) => (
              <div key={user}>
                <div className="flex items-center gap-2 px-5 py-3 bg-gray-50">
                  <div className="w-7 h-7 rounded-full bg-dark-green/10 flex items-center justify-center text-xs font-bold text-dark-green uppercase">
                    {user.charAt(0)}
                  </div>
                  <span className="text-sm font-bold text-gray-700">{user}</span>
                  <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">{events.length} actions</span>
                </div>
                <table className="w-full min-w-[700px]">
                  <tbody>
                    {events.map((event) => <EventRow key={event.id} event={event} />)}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
