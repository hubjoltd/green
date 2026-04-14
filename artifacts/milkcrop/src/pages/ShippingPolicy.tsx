import { Link } from "wouter";
import { ArrowLeft, Truck, Clock, MapPin, Package, AlertCircle, CheckCircle } from "lucide-react";

export default function ShippingPolicy() {
  return (
    <div className="min-h-screen bg-amber-50 pt-24 pb-20">
      <div className="max-w-3xl mx-auto px-4">
        <Link href="/">
          <button className="flex items-center gap-2 text-gray-500 hover:text-dark-green transition-colors mb-8 text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </button>
        </Link>

        <div className="bg-white rounded-3xl shadow-sm border border-amber-100 overflow-hidden">
          {/* Header */}
          <div className="bg-dark-green px-8 py-10">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-yellow-400 rounded-xl flex items-center justify-center">
                <Truck className="w-5 h-5 text-dark-green" />
              </div>
              <span className="text-yellow-400 text-sm font-bold uppercase tracking-widest">Milk Crop</span>
            </div>
            <h1 className="text-3xl font-black text-white">Shipping Policy</h1>
            <p className="text-green-300 text-sm mt-1">Last updated: April 2025</p>
          </div>

          <div className="px-8 py-10 space-y-8 text-gray-700">

            {/* Overview */}
            <section>
              <p className="text-base leading-relaxed">
                At Milk Crop, we are committed to delivering our premium A2 Ghee and dairy products safely and promptly to your doorstep. Please read our shipping policy carefully to understand our delivery process.
              </p>
            </section>

            {/* Delivery Areas */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <MapPin className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Delivery Areas</h2>
              </div>
              <div className="bg-green-50 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                  <span>We ship <strong>Pan India</strong> — all states and union territories</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                  <span>Delivery available to metro cities, tier-2, and tier-3 towns</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                  <span>Remote areas may take additional 2–3 days</span>
                </div>
              </div>
            </section>

            {/* Shipping Charges */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Package className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Shipping Charges</h2>
              </div>
              <div className="overflow-hidden rounded-2xl border border-gray-100">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-dark-green text-white">
                      <th className="px-5 py-3 text-left font-semibold">Payment Method</th>
                      <th className="px-5 py-3 text-left font-semibold">Shipping Charge</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-100">
                      <td className="px-5 py-3 text-gray-700">Cash on Delivery (COD)</td>
                      <td className="px-5 py-3 font-semibold text-gray-800">₹99</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-gray-700">Prepaid (Online Payment — UPI / Card / NetBanking)</td>
                      <td className="px-5 py-3 font-bold text-green-700">FREE</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500 mt-3">* Pay online and enjoy free shipping on every order, regardless of order value.</p>
            </section>

            {/* Delivery Time */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Estimated Delivery Time</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { zone: "Metro Cities", time: "2–4 Business Days", cities: "Delhi, Mumbai, Bangalore, Hyderabad, Chennai, Kolkata, Pune" },
                  { zone: "Tier-2 Cities", time: "3–5 Business Days", cities: "Jaipur, Lucknow, Chandigarh, Bhopal, Indore, Nagpur, Surat" },
                  { zone: "Remote Areas", time: "5–8 Business Days", cities: "Northeast India, Hilly regions, Islands, Remote pincodes" },
                ].map(({ zone, time, cities }) => (
                  <div key={zone} className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
                    <div className="font-bold text-dark-green text-sm mb-1">{zone}</div>
                    <div className="text-yellow-600 font-semibold text-sm mb-2">{time}</div>
                    <div className="text-xs text-gray-500 leading-relaxed">{cities}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-3">* Business days are Monday to Saturday (excluding public holidays). Delivery times are estimates and may vary due to courier delays or external factors.</p>
            </section>

            {/* Order Processing */}
            <section>
              <h2 className="text-xl font-bold text-dark-green mb-4">Order Processing</h2>
              <ul className="space-y-3 text-sm">
                {[
                  "Orders are processed within 24–48 hours of confirmation.",
                  "Orders placed on Sundays or public holidays will be processed the next working day.",
                  "You will receive a WhatsApp/SMS notification with your tracking number once your order is dispatched.",
                  "We use trusted courier partners including Blue Dart, Delhivery, and DTDC for all shipments.",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-yellow-400 text-dark-green flex items-center justify-center flex-shrink-0 font-bold text-xs mt-0.5">{i + 1}</div>
                    <span className="text-gray-700 leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Packaging */}
            <section>
              <h2 className="text-xl font-bold text-dark-green mb-3">Packaging</h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                All our products are carefully packaged to ensure they reach you in perfect condition. Ghee jars are secured with tamper-evident seals and packed in bubble wrap and sturdy outer boxes. We take full responsibility for any damage caused during transit.
              </p>
            </section>

            {/* Damaged / Lost Shipments */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-red-500" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Damaged or Lost Shipments</h2>
              </div>
              <div className="bg-red-50 rounded-2xl p-5 border border-red-100 text-sm text-gray-700 space-y-2">
                <p>If your order arrives damaged or is lost in transit, please contact us within <strong>48 hours of delivery</strong> with:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Your order number</li>
                  <li>Photographs of the damaged product/packaging</li>
                  <li>A brief description of the issue</li>
                </ul>
                <p className="mt-2">We will arrange a replacement or full refund at no additional cost to you.</p>
              </div>
            </section>

            {/* Contact */}
            <section className="bg-dark-green rounded-2xl p-6 text-center">
              <p className="text-white font-semibold mb-1">Have a shipping question?</p>
              <p className="text-green-300 text-sm mb-4">Our team is happy to help you track your order or resolve any delivery issues.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a href="https://wa.me/918096669552" target="_blank" rel="noopener noreferrer"
                  className="bg-[#25D366] text-white font-bold px-6 py-2.5 rounded-xl text-sm hover:bg-green-500 transition-colors">
                  WhatsApp Us
                </a>
                <a href="mailto:contact@milkcrop.in"
                  className="bg-yellow-400 text-dark-green font-bold px-6 py-2.5 rounded-xl text-sm hover:bg-yellow-300 transition-colors">
                  contact@milkcrop.in
                </a>
              </div>
            </section>

          </div>
        </div>
      </div>
    </div>
  );
}
