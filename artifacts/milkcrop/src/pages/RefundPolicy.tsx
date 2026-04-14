import { Link } from "wouter";
import { ArrowLeft, RotateCcw, CheckCircle, XCircle, Clock, AlertCircle, IndianRupee } from "lucide-react";

export default function RefundPolicy() {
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
                <RotateCcw className="w-5 h-5 text-dark-green" />
              </div>
              <span className="text-yellow-400 text-sm font-bold uppercase tracking-widest">Milk Crop</span>
            </div>
            <h1 className="text-3xl font-black text-white">Return & Refund Policy</h1>
            <p className="text-green-300 text-sm mt-1">Last updated: April 2025</p>
          </div>

          <div className="px-8 py-10 space-y-8 text-gray-700">

            {/* Overview */}
            <section>
              <p className="text-base leading-relaxed">
                Your satisfaction is our highest priority. We stand behind the quality of every product we ship. This policy outlines when and how you can request a return or refund.
              </p>
            </section>

            {/* What We Accept */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Eligible for Return / Refund</h2>
              </div>
              <div className="space-y-3">
                {[
                  { title: "Damaged Product", desc: "Product arrived broken, cracked, or with a compromised seal." },
                  { title: "Wrong Item Received", desc: "You received a different product or size than what you ordered." },
                  { title: "Expired Product", desc: "Product received past its manufacturing or best-before date." },
                  { title: "Missing Items", desc: "Part of your order was not delivered but marked as delivered." },
                  { title: "Quality Issue", desc: "Product quality does not meet our promised standards (smell, colour, texture anomaly)." },
                ].map(({ title, desc }) => (
                  <div key={title} className="flex items-start gap-3 bg-green-50 rounded-xl p-4 border border-green-100">
                    <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-sm text-gray-900">{title}</div>
                      <div className="text-sm text-gray-600 mt-0.5">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* What We Don't Accept */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <XCircle className="w-4 h-4 text-red-500" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Not Eligible for Return</h2>
              </div>
              <div className="space-y-3">
                {[
                  { title: "Change of Mind", desc: "We do not accept returns if you simply changed your mind after purchase." },
                  { title: "Opened / Used Products", desc: "Products that have been opened and used (unless there is a quality issue)." },
                  { title: "Incorrect Address Delivery", desc: "If the delivery failed due to an incorrect address provided at checkout." },
                  { title: "After 7 Days", desc: "Return requests raised more than 7 days after delivery will not be accepted." },
                ].map(({ title, desc }) => (
                  <div key={title} className="flex items-start gap-3 bg-red-50 rounded-xl p-4 border border-red-100">
                    <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-sm text-gray-900">{title}</div>
                      <div className="text-sm text-gray-600 mt-0.5">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* How to Request */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">How to Raise a Return / Refund Request</h2>
              </div>
              <ol className="space-y-4">
                {[
                  { step: "Contact Us Within 7 Days", desc: 'WhatsApp us at +91 80966 69552 or email contact@milkcrop.in within 7 days of receiving your order.' },
                  { step: "Share Proof", desc: "Send your order number and clear photographs or a short video showing the issue with the product or packaging." },
                  { step: "We Review", desc: "Our team will review your request within 24–48 business hours and get back to you with a resolution." },
                  { step: "Resolution", desc: "We will offer either a free replacement shipment or a full refund to your original payment method." },
                ].map(({ step, desc }, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-dark-green text-white flex items-center justify-center flex-shrink-0 font-bold text-sm">{i + 1}</div>
                    <div>
                      <div className="font-bold text-gray-900 text-sm">{step}</div>
                      <div className="text-sm text-gray-600 mt-1 leading-relaxed">{desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Refund Timeline */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Refund Timeline</h2>
              </div>
              <div className="overflow-hidden rounded-2xl border border-gray-100">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-dark-green text-white">
                      <th className="px-5 py-3 text-left font-semibold">Payment Method</th>
                      <th className="px-5 py-3 text-left font-semibold">Refund Timeline</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { method: "UPI / Net Banking / Debit Card", time: "5–7 Business Days" },
                      { method: "Credit Card", time: "7–10 Business Days" },
                      { method: "Cash on Delivery (COD)", time: "Refund via Bank Transfer within 5–7 days" },
                      { method: "Replacement", time: "Dispatched within 2–3 Business Days" },
                    ].map(({ method, time }, i) => (
                      <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="px-5 py-3 text-gray-700">{method}</td>
                        <td className="px-5 py-3 font-semibold text-gray-800">{time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500 mt-2">* Timelines are from the date we approve your refund request. Bank processing times may vary.</p>
            </section>

            {/* COD Refunds */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <IndianRupee className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Cash on Delivery (COD) Refunds</h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">
                For orders paid via Cash on Delivery, refunds are processed via bank transfer (NEFT/IMPS). Please share your bank account details (account number, IFSC code, and account holder name) when raising your refund request. We do not process cash refunds.
              </p>
            </section>

            {/* Contact */}
            <section className="bg-dark-green rounded-2xl p-6 text-center">
              <p className="text-white font-semibold mb-1">Need to raise a return or refund?</p>
              <p className="text-green-300 text-sm mb-4">Our support team responds within 24 hours, Monday to Saturday.</p>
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
