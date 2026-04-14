import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

type Endpoint = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  description: string;
  requestBody?: unknown;
  response: unknown;
  notes?: string;
};

type Category = { label: string; color: string; endpoints: Endpoint[] };

const METHOD_COLORS: Record<string, string> = {
  GET:    "bg-blue-100 text-blue-700",
  POST:   "bg-green-100 text-green-700",
  PUT:    "bg-yellow-100 text-yellow-700",
  PATCH:  "bg-orange-100 text-orange-700",
  DELETE: "bg-red-100 text-red-700",
};

const API_CATEGORIES: Category[] = [
  {
    label: "Authentication",
    color: "purple",
    endpoints: [
      {
        method: "POST", path: "/api/auth/send-otp",
        description: "Send OTP to customer phone via WhatsApp (MSG91)",
        requestBody: { phone: "9876543210" },
        response: { success: true, message: "OTP sent via WhatsApp" },
      },
      {
        method: "POST", path: "/api/auth/verify-otp",
        description: "Verify OTP and create session",
        requestBody: { phone: "9876543210", otp: "123456" },
        response: { success: true, user: { id: 1, phone: "9876543210", name: "John Doe", email: "john@example.com" } },
      },
      {
        method: "GET", path: "/api/auth/me",
        description: "Get current logged-in customer profile",
        response: { id: 1, phone: "9876543210", name: "John Doe", email: "john@example.com", address: "123 Main St", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
      },
      {
        method: "POST", path: "/api/auth/logout",
        description: "Log out the current customer session",
        response: { success: true },
      },
    ],
  },
  {
    label: "Products",
    color: "green",
    endpoints: [
      {
        method: "GET", path: "/api/products",
        description: "List all products (with variants, images, stock)",
        response: [{ id: 3, name: "A2 Cow Ghee", description: "Premium bilona ghee", variants: [{ size: "250ml", price: 375, stock: 100 }, { size: "500ml", price: 699, stock: 80 }, { size: "1000ml", price: 875, stock: 60 }], images: ["https://..."], active: true }],
      },
      {
        method: "GET", path: "/api/products/:id",
        description: "Get single product by ID",
        response: { id: 3, name: "A2 Cow Ghee", variants: [], reviews: [], rating: 4.8 },
      },
      {
        method: "POST", path: "/api/products",
        description: "Create a new product (admin)",
        requestBody: { name: "A2 Buffalo Ghee", description: "...", category: "ghee", variants: [{ size: "500ml", price: 699, stock: 50 }], active: true },
        response: { id: 5, name: "A2 Buffalo Ghee", createdAt: "2026-04-07T10:00:00Z" },
      },
      {
        method: "PUT", path: "/api/products/:id",
        description: "Update product details (admin)",
        requestBody: { name: "A2 Cow Ghee Premium", description: "Updated description", active: true },
        response: { id: 3, name: "A2 Cow Ghee Premium", updatedAt: "2026-04-07T10:00:00Z" },
      },
      {
        method: "DELETE", path: "/api/products/:id",
        description: "Delete a product (admin)",
        response: { success: true },
      },
    ],
  },
  {
    label: "Orders",
    color: "amber",
    endpoints: [
      {
        method: "POST", path: "/api/orders",
        description: "Create a new customer order (COD or online)",
        requestBody: {
          customerName: "John Doe", customerEmail: "john@example.com", customerPhone: "9876543210",
          shippingAddress: "123 Main St", city: "Mumbai", state: "Maharashtra", pincode: "400001", country: "India",
          paymentMode: "cod",
          items: [{ productId: 3, quantity: 2, weight: "1000ml", price: 875 }, { productId: 4, quantity: 1, weight: "500g", price: 0 }],
        },
        response: { id: 42, status: "pending", totalAmount: 1750, createdAt: "2026-04-07T10:00:00Z" },
        notes: "Free gift items have price: 0. Payment modes: cod | online",
      },
      {
        method: "GET", path: "/api/orders",
        description: "List all orders (admin). Supports ?status=pending&page=1&limit=20",
        response: { orders: [{ id: 42, customerName: "John Doe", totalAmount: 1750, status: "pending", createdAt: "..." }], total: 150, page: 1 },
      },
      {
        method: "GET", path: "/api/orders/:id",
        description: "Get full order details including items, tracking, payment status",
        response: { id: 42, customerName: "John Doe", items: [], awbCode: "1234567890", shipmentId: "FSH123", status: "shipped" },
      },
      {
        method: "PATCH", path: "/api/orders/:id/status",
        description: "Update order status (admin)",
        requestBody: { status: "shipped", note: "Dispatched via Fship" },
        response: { id: 42, status: "shipped", updatedAt: "2026-04-07T10:00:00Z" },
        notes: "Valid statuses: pending | confirmed | processing | shipped | delivered | cancelled | refunded",
      },
      {
        method: "POST", path: "/api/orders/:id/ship",
        description: "Manually trigger Fship shipment creation for an order",
        response: { success: true, shipment: { awb_code: "9876543210", shipment_id: "FSH456" } },
      },
      {
        method: "GET", path: "/api/orders/:id/tracking",
        description: "Get live Fship tracking events for an order",
        response: { awbCode: "9876543210", shipmentId: "FSH456", tracking: { status: "In Transit", events: [{ date: "2026-04-07", description: "Picked up from warehouse" }] } },
      },
      {
        method: "POST", path: "/api/orders/shipping-rates",
        description: "Get Fship shipping rates for a pincode",
        requestBody: { pincode: "110001", weightKg: 1.0, cod: false },
        response: { rates: [{ courier: "Delhivery", rate: 65, eta: "3-5 days" }] },
      },
      {
        method: "GET", path: "/api/customers/:phone/orders",
        description: "Get all orders for a customer by phone (customer self-service)",
        response: [{ id: 42, status: "shipped", totalAmount: 1750, createdAt: "..." }],
      },
    ],
  },
  {
    label: "Offers & Coupons",
    color: "pink",
    endpoints: [
      {
        method: "GET", path: "/api/offers",
        description: "List all offers. Filter: ?active=true",
        response: [{ id: 4, title: "Buy 2 × 1L Cow Ghee, Get 500g Buffalo FREE", offerType: "gift", code: null, productId: 3, minQuantity: 2, giftProductId: 4, giftVariantSize: "500g", giftQuantity: 1, active: true }],
      },
      {
        method: "GET", path: "/api/offers/auto-gift",
        description: "Returns all active gift offers with no coupon code (auto-applied to cart)",
        response: { found: true, offers: [{ offerId: 4, title: "...", productId: 3, minQuantity: 2, giftProductId: 4, giftProductName: "A2 Buffalo Ghee", giftVariantSize: "500g", giftQuantity: 1 }] },
        notes: "Cart calls this on load and applies best matching offer per trigger product automatically",
      },
      {
        method: "POST", path: "/api/offers/apply-coupon",
        description: "Validate and apply a coupon code (for offers WITH a code)",
        requestBody: { code: "SAVE10", items: [{ productId: 3, quantity: 1, price: 875 }] },
        response: { valid: true, offerId: 8, offerType: "discount", discountPercent: 10, discountAmount: 87.5, title: "10% Off" },
      },
      {
        method: "POST", path: "/api/offers",
        description: "Create new offer (admin)",
        requestBody: { title: "Free 200g Buffalo Ghee", offerType: "gift", productId: 3, minQuantity: 1, giftProductId: 4, giftVariantSize: "200g", giftQuantity: 1, active: true },
        response: { id: 9, title: "Free 200g Buffalo Ghee", active: true },
        notes: "Leave code empty/null to make the offer auto-apply to all carts",
      },
    ],
  },
  {
    label: "Payment (Easebuzz)",
    color: "indigo",
    endpoints: [
      {
        method: "POST", path: "/api/payment/initiate",
        description: "Initiate Easebuzz payment — returns redirect URL for UPI/Card/NetBanking",
        requestBody: { orderId: 42, amount: 1750, customerName: "John Doe", customerEmail: "john@example.com", customerPhone: "9876543210", productinfo: "A2 Cow Ghee 2x1L", txnid: "MC1712345678901" },
        response: { success: true, redirectUrl: "https://pay.easebuzz.in/pay/...", txnid: "MC1712345678901" },
        notes: "Frontend redirects the browser to redirectUrl. After payment, Easebuzz calls the callback.",
      },
      {
        method: "POST", path: "/api/payment/callback",
        description: "Easebuzz payment callback (webhook) — updates order payment status",
        requestBody: { txnid: "MC1712345678901", status: "success", amount: "1750.00", hash: "...", mihpayid: "403993715523456" },
        response: { received: true },
        notes: "This endpoint is called BY Easebuzz servers after payment. Hash is verified server-side.",
      },
      {
        method: "POST", path: "/api/orders/payment-confirm",
        description: "Confirm online payment and mark order as confirmed",
        requestBody: { txnid: "MC1712345678901", status: "success" },
        response: { success: true, orderId: 42, status: "confirmed" },
      },
    ],
  },
  {
    label: "Analytics",
    color: "cyan",
    endpoints: [
      {
        method: "POST", path: "/api/analytics/visit",
        description: "Track a page visit (called automatically on every route change)",
        requestBody: { page: "/products/3", sessionId: "sess_abc123", referrer: "https://google.com", userAgent: "Mozilla/5.0..." },
        response: { recorded: true },
      },
      {
        method: "GET", path: "/api/admin/analytics",
        description: "Get aggregated analytics for admin dashboard",
        response: { totalVisits: 1543, uniqueVisitors: 892, topPages: [{ page: "/", visits: 430 }, { page: "/products/3", visits: 210 }], abandonedCarts: [{ sessionId: "...", items: 2, lastSeen: "2026-04-07" }] },
      },
    ],
  },
  {
    label: "Reviews",
    color: "yellow",
    endpoints: [
      {
        method: "GET", path: "/api/reviews",
        description: "List product reviews. Filter: ?productId=3&featured=true",
        response: [{ id: 1, productId: 3, customerName: "Priya S.", rating: 5, comment: "Amazing ghee!", featured: true, createdAt: "..." }],
      },
      {
        method: "POST", path: "/api/reviews",
        description: "Submit a product review",
        requestBody: { productId: 3, customerName: "Rahul M.", customerPhone: "9876543210", rating: 5, comment: "Best ghee I've ever had!" },
        response: { id: 15, approved: false, createdAt: "2026-04-07T10:00:00Z" },
      },
      {
        method: "PATCH", path: "/api/reviews/:id/featured",
        description: "Toggle review featured status (admin)",
        requestBody: { featured: true },
        response: { id: 15, featured: true },
      },
    ],
  },
  {
    label: "Admin",
    color: "slate",
    endpoints: [
      {
        method: "POST", path: "/api/admin/login",
        description: "Admin panel login (username + password)",
        requestBody: { username: "milkcrop", password: "ghee@2026" },
        response: { success: true, token: "eyJ...", role: "owner", username: "milkcrop" },
      },
      {
        method: "GET", path: "/api/admin/users",
        description: "List all admin users (owner only)",
        response: [{ id: 1, username: "milkcrop", role: "owner", createdAt: "..." }],
      },
      {
        method: "GET", path: "/api/orders/stats/summary",
        description: "Get order stats summary for admin dashboard",
        response: { totalOrders: 145, totalRevenue: 125430, pendingOrders: 12, shippedOrders: 89, averageOrderValue: 865 },
      },
      {
        method: "GET", path: "/api/orders/abandoned",
        description: "Get abandoned cart sessions (admin)",
        response: [{ sessionId: "sess_xyz", lastPage: "/cart", itemCount: 2, createdAt: "..." }],
      },
      {
        method: "GET", path: "/api/admin/analytics",
        description: "Full analytics report (admin only)",
        response: { totalVisits: 1543, uniqueVisitors: 892, topPages: [], abandonedCarts: [] },
      },
    ],
  },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied to clipboard");
  };
  return (
    <button onClick={handleCopy} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-gray-400 hover:text-gray-600">
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function JsonBlock({ data, label }: { data: unknown; label: string }) {
  const json = JSON.stringify(data, null, 2);
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between px-3 py-1.5 bg-gray-800 rounded-t-lg">
        <span className="text-xs font-mono text-gray-400">{label}</span>
        <CopyButton text={json} />
      </div>
      <pre className="bg-gray-900 text-green-300 text-xs font-mono p-3 rounded-b-lg overflow-x-auto leading-relaxed max-h-64 overflow-y-auto whitespace-pre-wrap break-all">
        {json}
      </pre>
    </div>
  );
}

function EndpointCard({ ep }: { ep: Endpoint }) {
  const [open, setOpen] = useState(false);
  const curlLines = [
    `curl -X ${ep.method} "${BASE}${ep.path}"`,
    `  -H "Content-Type: application/json"`,
    ep.requestBody ? `  -d '${JSON.stringify(ep.requestBody)}'` : null,
  ].filter(Boolean).join(" \\\n");

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-white hover:bg-gray-50 text-left"
      >
        <span className={`px-2 py-0.5 rounded text-xs font-black font-mono min-w-[54px] text-center ${METHOD_COLORS[ep.method]}`}>
          {ep.method}
        </span>
        <span className="font-mono text-sm text-gray-800 flex-1">{ep.path}</span>
        <span className="text-xs text-gray-400 hidden sm:block truncate max-w-xs">{ep.description}</span>
        {open ? <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-4 bg-gray-50 border-t border-gray-200 space-y-3">
              <p className="text-sm text-gray-600">{ep.description}</p>
              {ep.notes && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg">
                  ⚠️ {ep.notes}
                </div>
              )}
              {ep.requestBody && <JsonBlock data={ep.requestBody} label="Request Body (JSON)" />}
              <JsonBlock data={ep.response} label="Response (JSON)" />
              <div className="mt-2">
                <div className="flex items-center justify-between px-3 py-1.5 bg-gray-800 rounded-t-lg">
                  <span className="text-xs font-mono text-gray-400">cURL Example</span>
                  <CopyButton text={curlLines} />
                </div>
                <pre className="bg-gray-900 text-blue-300 text-xs font-mono p-3 rounded-b-lg overflow-x-auto whitespace-pre-wrap break-all">
                  {curlLines}
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const COLOR_MAP: Record<string, string> = {
  purple: "bg-purple-100 text-purple-700 border-purple-200",
  green:  "bg-green-100 text-green-700 border-green-200",
  amber:  "bg-amber-100 text-amber-700 border-amber-200",
  pink:   "bg-pink-100 text-pink-700 border-pink-200",
  indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
  cyan:   "bg-cyan-100 text-cyan-700 border-cyan-200",
  yellow: "bg-yellow-100 text-yellow-700 border-yellow-200",
  slate:  "bg-slate-100 text-slate-700 border-slate-200",
};

export default function AdminApiDocs() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const displayed = activeCategory
    ? API_CATEGORIES.filter((c) => c.label === activeCategory)
    : API_CATEGORIES;

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">API Documentation</h1>
        <p className="text-green-200">All internal REST APIs — request / response JSON reference</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-green-300">
          <span className="bg-green-800 px-2 py-1 rounded font-mono">Base URL: {BASE || "https://your-app.replit.app"}/api</span>
          <span className="bg-green-800 px-2 py-1 rounded">Content-Type: application/json</span>
        </div>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setActiveCategory(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
            !activeCategory ? "bg-white text-dark-green border-white" : "bg-transparent text-white border-white/30 hover:border-white/60"
          }`}
        >
          All ({API_CATEGORIES.reduce((s, c) => s + c.endpoints.length, 0)})
        </button>
        {API_CATEGORIES.map((cat) => (
          <button
            key={cat.label}
            onClick={() => setActiveCategory(activeCategory === cat.label ? null : cat.label)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              activeCategory === cat.label ? "bg-white text-dark-green border-white" : "bg-transparent text-white border-white/30 hover:border-white/60"
            }`}
          >
            {cat.label} ({cat.endpoints.length})
          </button>
        ))}
      </div>

      {/* Categories */}
      <div className="space-y-6">
        {displayed.map((cat) => (
          <div key={cat.label} className="bg-white rounded-2xl overflow-hidden shadow-sm">
            <div className={`px-5 py-3 border-b ${COLOR_MAP[cat.color]} flex items-center gap-2`}>
              <span className="font-bold">{cat.label}</span>
              <span className="text-xs opacity-70">{cat.endpoints.length} endpoint{cat.endpoints.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="p-4 space-y-2">
              {cat.endpoints.map((ep) => (
                <EndpointCard key={`${ep.method}-${ep.path}`} ep={ep} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
