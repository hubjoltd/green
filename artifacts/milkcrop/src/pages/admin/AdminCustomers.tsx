import { useMemo, useState } from "react";
import { useListOrders } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Search, Phone, Mail, MapPin, ShoppingBag, IndianRupee, Calendar, ChevronRight } from "lucide-react";

interface Customer {
  phone: string;
  name: string;
  email: string;
  city: string;
  state: string;
  address: string;
  orderCount: number;
  totalSpent: number;
  firstOrder: string;
  lastOrder: string;
}

export default function AdminCustomers() {
  const { data: orders = [], isLoading } = useListOrders({});
  const [search, setSearch] = useState("");
  const [, navigate] = useLocation();

  const customers: Customer[] = useMemo(() => {
    const map = new Map<string, Customer>();
    for (const o of orders) {
      const phone = o.customerPhone ?? "unknown";
      const existing = map.get(phone);
      const date = o.createdAt ? new Date(o.createdAt).toISOString() : new Date().toISOString();
      if (!existing) {
        map.set(phone, {
          phone,
          name: o.customerName,
          email: o.customerEmail ?? "",
          city: o.city ?? "",
          state: (o as any).state ?? "",
          address: o.shippingAddress ?? "",
          orderCount: 1,
          totalSpent: o.total,
          firstOrder: date,
          lastOrder: date,
        });
      } else {
        existing.orderCount += 1;
        existing.totalSpent += o.total;
        if (date < existing.firstOrder) existing.firstOrder = date;
        if (date > existing.lastOrder) existing.lastOrder = date;
        if (!existing.email && o.customerEmail) existing.email = o.customerEmail;
        if (!existing.city && o.city) existing.city = o.city;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const filtered = customers.filter((c) =>
    !search ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Customers</h1>
          <p className="text-green-300">{customers.length} registered customers</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            className="pl-9 pr-4 py-2 rounded-full border border-amber-200 bg-white text-sm focus:outline-none w-56"
          />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Customers", value: customers.length, color: "bg-yellow-400", icon: "👤" },
          { label: "Total Revenue", value: `₹${customers.reduce((s, c) => s + c.totalSpent, 0).toLocaleString("en-IN")}`, color: "bg-green-400", icon: "💰" },
          { label: "Avg. Order Value", value: `₹${orders.length > 0 ? Math.round(orders.reduce((s, o) => s + o.total, 0) / orders.length).toLocaleString("en-IN") : 0}`, color: "bg-blue-400", icon: "📦" },
          { label: "Repeat Customers", value: customers.filter((c) => c.orderCount > 1).length, color: "bg-purple-400", icon: "🔄" },
        ].map(({ label, value, color, icon }) => (
          <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center text-lg mb-3`}>{icon}</div>
            <div className="text-2xl font-bold text-gray-900">{value}</div>
            <div className="text-sm text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl h-64 animate-pulse" />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Customer</th>
                  <th className="px-5 py-3 text-left">Contact</th>
                  <th className="px-5 py-3 text-left">Location</th>
                  <th className="px-5 py-3 text-left">Orders</th>
                  <th className="px-5 py-3 text-left">Total Spent</th>
                  <th className="px-5 py-3 text-left">First Order</th>
                  <th className="px-5 py-3 text-left">Last Order</th>
                  <th className="px-5 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-gray-400">No customers found</td>
                  </tr>
                ) : filtered.map((c) => (
                  <tr
                    key={c.phone}
                    className="hover:bg-yellow-50/60 transition-colors cursor-pointer group"
                    onClick={() => navigate(`/admin/customers/${encodeURIComponent(c.phone)}`)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-yellow-400 flex items-center justify-center text-dark-green font-bold text-sm flex-shrink-0">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900 text-sm">{c.name}</div>
                          {c.orderCount > 1 && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">Repeat</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-sm text-gray-700 mb-0.5">
                        <Phone className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                        <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="hover:text-green-700 hover:underline">
                          {c.phone}
                        </a>
                      </div>
                      {c.email && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Mail className="w-3 h-3 flex-shrink-0" />
                          {c.email}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {c.city && (
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                          {c.city}{c.state ? `, ${c.state}` : ""}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <ShoppingBag className="w-3.5 h-3.5 text-gray-400" />
                        <span className="font-semibold text-gray-900">{c.orderCount}</span>
                        <span className="text-gray-400 text-xs">order{c.orderCount !== 1 ? "s" : ""}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 font-bold text-gray-900">
                        <IndianRupee className="w-3.5 h-3.5 text-green-600" />
                        {c.totalSpent.toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(c.firstOrder).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(c.lastOrder).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-yellow-500 group-hover:translate-x-0.5 transition-all" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
