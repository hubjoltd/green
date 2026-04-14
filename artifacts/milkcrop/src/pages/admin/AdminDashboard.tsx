import { motion } from "framer-motion";
import { ShoppingBag, Package, TrendingUp, Clock, CheckCircle, Truck, XCircle, IndianRupee } from "lucide-react";
import { useGetOrderStats, useGetProductStats } from "@workspace/api-client-react";
import { Link } from "wouter";

function StatCard({ title, value, icon: Icon, color, sub }: {
  title: string; value: string | number; icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      <div className="text-3xl font-bold text-gray-800 mb-1">{value}</div>
      <div className="text-sm text-gray-500">{title}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </motion.div>
  );
}

export default function AdminDashboard() {
  const { data: orderStats, isLoading: loadingOrders } = useGetOrderStats();
  const { data: productStats, isLoading: loadingProducts } = useGetProductStats();

  const statusCards = [
    { key: "pending", label: "Pending", icon: Clock, color: "bg-yellow-500", value: orderStats?.pendingOrders ?? 0 },
    { key: "confirmed", label: "Confirmed", icon: CheckCircle, color: "bg-blue-500", value: orderStats?.confirmedOrders ?? 0 },
    { key: "shipped", label: "Shipped", icon: Truck, color: "bg-purple-500", value: orderStats?.shippedOrders ?? 0 },
    { key: "delivered", label: "Delivered", icon: CheckCircle, color: "bg-green-500", value: orderStats?.deliveredOrders ?? 0 },
    { key: "cancelled", label: "Cancelled", icon: XCircle, color: "bg-red-500", value: orderStats?.cancelledOrders ?? 0 },
  ];

  if (loadingOrders || loadingProducts) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="animate-spin w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-green-300">Welcome back! Here is your store overview.</p>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Revenue"
          value={`₹${(orderStats?.totalRevenue ?? 0).toLocaleString("en-IN")}`}
          icon={IndianRupee}
          color="bg-yellow-500"
          sub="All time"
        />
        <StatCard
          title="Total Orders"
          value={orderStats?.totalOrders ?? 0}
          icon={ShoppingBag}
          color="bg-dark-green"
          sub="All time"
        />
        <StatCard
          title="Total Products"
          value={productStats?.totalProducts ?? 0}
          icon={Package}
          color="bg-blue-500"
          sub={`${productStats?.featuredProducts ?? 0} featured`}
        />
        <StatCard
          title="Total Stock"
          value={productStats?.totalStock ?? 0}
          icon={TrendingUp}
          color="bg-purple-500"
          sub="Units available"
        />
      </div>

      {/* Order Status */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
        {statusCards.map(({ key, label, icon: Icon, color, value }) => (
          <div key={key} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mx-auto mb-3`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div className="text-2xl font-bold text-gray-800">{value}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      {orderStats?.recentOrders && orderStats.recentOrders.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-gray-800">Recent Orders</h2>
            <Link href="/admin/orders">
              <button className="text-sm text-dark-green hover:underline font-medium">View all</button>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Order ID</th>
                  <th className="px-5 py-3 text-left">Customer</th>
                  <th className="px-5 py-3 text-left">Amount</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orderStats.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 text-sm font-medium text-dark-green">#{order.id}</td>
                    <td className="px-5 py-4 text-sm text-gray-800">{order.customerName}</td>
                    <td className="px-5 py-4 text-sm font-semibold text-gray-800">₹{order.total}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-500">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN") : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {productStats?.categoryCounts && (
        <div className="mt-6 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-800 mb-4">Products by Category</h2>
          <div className="flex flex-wrap gap-3">
            {Object.entries(productStats.categoryCounts).map(([cat, count]) => (
              <div key={cat} className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
                <span className="font-semibold text-dark-green capitalize">{cat}</span>
                <span className="text-gray-500 text-sm ml-2">({count} products)</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    shipped: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${styles[status] ?? "bg-gray-100 text-gray-800"}`}>
      {status}
    </span>
  );
}
