import { useRef } from "react";
import { X, Printer, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";

interface OrderItem {
  productName: string;
  weight?: string;
  quantity: number;
  price: number;
}

interface InvoiceOrder {
  id: number;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  city?: string | null;
  pincode?: string | null;
  total: number;
  items: OrderItem[];
  createdAt?: string | null;
  status: string;
}

interface Props {
  order: InvoiceOrder;
  onClose: () => void;
}

const COMPANY = {
  name: "Milk Crop",
  tagline: "Premium A2 Ghee",
  address: "Your Business Address, City, State - 000000",
  phone: "+91 98765 43210",
  email: "contact@milkcrop.in",
  gstin: "GSTIN (if applicable)",
};

export default function InvoiceModal({ order, onClose }: Props) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html><head><title>Invoice #${order.id} - Milk Crop</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 13px; color: #1a1a1a; padding: 24px; }
        .invoice-wrap { max-width: 700px; margin: 0 auto; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1a4731; padding-bottom: 16px; margin-bottom: 20px; }
        .logo { font-size: 22px; font-weight: 800; color: #1a4731; }
        .logo span { color: #d97706; }
        .tagline { font-size: 11px; color: #555; margin-top: 2px; }
        .invoice-meta { text-align: right; font-size: 11px; color: #555; }
        .invoice-meta h2 { font-size: 18px; color: #1a4731; font-weight: 700; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
        .section-label { font-size: 10px; font-weight: 700; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
        .section-value { font-size: 13px; color: #1a1a1a; line-height: 1.6; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        thead tr { background: #1a4731; color: white; }
        th { padding: 8px 12px; font-size: 11px; text-align: left; font-weight: 600; }
        td { padding: 8px 12px; font-size: 12px; border-bottom: 1px solid #f0f0f0; }
        .text-right { text-align: right; }
        .total-row td { font-weight: 700; font-size: 14px; background: #f9f5eb; }
        .footer { text-align: center; font-size: 11px; color: #888; margin-top: 24px; border-top: 1px solid #eee; padding-top: 12px; }
        .status-badge { display: inline-block; background: #d1fae5; color: #065f46; border-radius: 20px; padding: 2px 10px; font-size: 11px; font-weight: 600; text-transform: capitalize; }
      </style></head><body>
      <div class="invoice-wrap">${content}</div>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  const shippingCost = order.total >= 999 ? 0 : 99;
  const subtotal = order.total - shippingCost;

  const waText = encodeURIComponent(
    `Hi ${order.customerName}! 🌿\n\nYour Milk Crop invoice for Order #${order.id}:\n\n` +
    order.items.map((i) => `• ${i.productName}${i.weight ? ` (${i.weight})` : ""} × ${i.quantity} = ₹${(i.price * i.quantity).toLocaleString("en-IN")}`).join("\n") +
    `\n${shippingCost > 0 ? `\nShipping: ₹${shippingCost}` : "\nShipping: FREE"}` +
    `\n*Total: ₹${order.total.toLocaleString("en-IN")}*\n\nStatus: ${order.status.toUpperCase()}\n\nThank you for choosing Milk Crop! 🙏`
  );

  const waPhone = order.customerPhone?.replace(/\D/g, "") ?? "";

  const invoiceDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
      >
        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <h2 className="font-bold text-dark-green text-lg">Invoice #{order.id}</h2>
          <div className="flex items-center gap-2">
            {waPhone && (
              <a
                href={`https://wa.me/${waPhone}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-[#25D366] hover:bg-green-500 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send via WhatsApp
              </a>
            )}
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-dark-green hover:bg-green-800 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Invoice content */}
        <div className="p-8" ref={printRef}>
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-dark-green pb-5 mb-6">
            <div>
              <div className="text-2xl font-black text-dark-green">Milk <span className="text-yellow-500">Crop</span></div>
              <div className="text-xs text-gray-500 mt-0.5">{COMPANY.tagline}</div>
              <div className="text-xs text-gray-500 mt-3 leading-relaxed">
                {COMPANY.address}<br />
                {COMPANY.phone} · {COMPANY.email}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black text-dark-green uppercase tracking-wider">Invoice</div>
              <div className="text-sm text-gray-600 mt-1">#{String(order.id).padStart(6, "0")}</div>
              <div className="text-xs text-gray-500 mt-1">{invoiceDate}</div>
              <div className="mt-2">
                <span className="inline-block bg-green-100 text-green-800 rounded-full px-3 py-0.5 text-xs font-semibold capitalize">{order.status}</span>
              </div>
            </div>
          </div>

          {/* Bill to + Company */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Bill To</div>
              <div className="font-bold text-gray-900">{order.customerName}</div>
              {order.customerPhone && <div className="text-sm text-gray-600">{order.customerPhone}</div>}
              {order.customerEmail && <div className="text-sm text-gray-600">{order.customerEmail}</div>}
            </div>
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Ship To</div>
              <div className="text-sm text-gray-700 leading-relaxed">
                {order.shippingAddress}
                {order.city ? `, ${order.city}` : ""}
                {order.pincode ? ` - ${order.pincode}` : ""}
              </div>
            </div>
          </div>

          {/* Items table */}
          <table className="w-full mb-4">
            <thead>
              <tr className="bg-dark-green text-white text-xs">
                <th className="px-4 py-2.5 text-left rounded-tl-lg">Item</th>
                <th className="px-4 py-2.5 text-left">Size / Weight</th>
                <th className="px-4 py-2.5 text-center">Qty</th>
                <th className="px-4 py-2.5 text-right">Unit Price</th>
                <th className="px-4 py-2.5 text-right rounded-tr-lg">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i} className="border-b border-gray-100">
                  <td className="px-4 py-3 font-medium text-gray-900 text-sm">{item.productName}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{item.weight ?? "—"}</td>
                  <td className="px-4 py-3 text-sm text-center text-gray-700">{item.quantity}</td>
                  <td className="px-4 py-3 text-sm text-right text-gray-700">₹{item.price.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900">₹{(item.price * item.quantity).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Shipping</span>
                <span>{shippingCost === 0 ? <span className="text-green-600 font-semibold">FREE</span> : `₹${shippingCost}`}</span>
              </div>
              <div className="flex justify-between font-black text-base text-dark-green border-t border-dark-green pt-2 mt-2">
                <span>Total</span>
                <span>₹{order.total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-5 border-t border-gray-200 text-center text-xs text-gray-400">
            Thank you for choosing Milk Crop! 🌿 For queries, reach us at {COMPANY.email} or {COMPANY.phone}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
