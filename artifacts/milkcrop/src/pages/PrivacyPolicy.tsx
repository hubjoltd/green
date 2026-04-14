import { Link } from "wouter";
import { ArrowLeft, Shield, Eye, Lock, Database, Bell, UserX, Mail } from "lucide-react";

export default function PrivacyPolicy() {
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
                <Shield className="w-5 h-5 text-dark-green" />
              </div>
              <span className="text-yellow-400 text-sm font-bold uppercase tracking-widest">Milk Crop</span>
            </div>
            <h1 className="text-3xl font-black text-white">Privacy Policy</h1>
            <p className="text-green-300 text-sm mt-1">Last updated: April 2025</p>
          </div>

          <div className="px-8 py-10 space-y-8 text-gray-700">

            {/* Introduction */}
            <section>
              <p className="text-base leading-relaxed">
                Milk Crop ("we", "us", or "our") operates the website <strong>milkcrop.in</strong> and is committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you visit our website or make a purchase.
              </p>
            </section>

            {/* Information We Collect */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Database className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Information We Collect</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm uppercase tracking-wide">Information You Provide</h3>
                  <ul className="space-y-2">
                    {[
                      "Name, phone number, and email address (at checkout or account creation)",
                      "Shipping address, city, state, and pincode",
                      "Payment information (processed securely by Easebuzz — we never store card details)",
                      "Order history and product preferences",
                      "Messages or queries submitted via WhatsApp or email",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full mt-2 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm uppercase tracking-wide">Information Collected Automatically</h3>
                  <ul className="space-y-2">
                    {[
                      "Browser type, operating system, and device information",
                      "IP address and approximate geographic location",
                      "Pages visited, time spent, and navigation path on our website",
                      "Referring URL (how you found us)",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full mt-2 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* How We Use It */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Eye className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">How We Use Your Information</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { title: "Order Fulfilment", desc: "Process and deliver your orders, send invoices and tracking updates." },
                  { title: "Customer Support", desc: "Respond to your queries, handle returns, and resolve issues." },
                  { title: "Account Management", desc: "Allow you to view order history and manage your profile." },
                  { title: "Communication", desc: "Send WhatsApp/SMS order updates and important service notifications." },
                  { title: "Improvement", desc: "Analyse usage patterns to improve our website and product offerings." },
                  { title: "Legal Compliance", desc: "Maintain records as required by Indian tax and business laws." },
                ].map(({ title, desc }) => (
                  <div key={title} className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                    <div className="font-bold text-dark-green text-sm mb-1">{title}</div>
                    <div className="text-xs text-gray-600 leading-relaxed">{desc}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Data Security */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Lock className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Data Security</h2>
              </div>
              <p className="text-sm leading-relaxed mb-3">
                We implement industry-standard security measures to protect your personal data:
              </p>
              <ul className="space-y-2 text-sm">
                {[
                  "All data transmissions are encrypted using SSL/TLS technology",
                  "Payment processing is handled by Easebuzz, a PCI-DSS compliant payment gateway — we never store card or UPI details",
                  "Access to customer data is restricted to authorised team members only",
                  "We regularly review and update our security practices",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            {/* Sharing */}
            <section>
              <h2 className="text-xl font-bold text-dark-green mb-3">Sharing of Information</h2>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                We do not sell, trade, or rent your personal information to third parties. We may share limited information with:
              </p>
              <ul className="space-y-3 text-sm">
                {[
                  { party: "Courier / Logistics Partners", reason: "To deliver your order (name, address, phone)" },
                  { party: "Payment Gateway (Easebuzz)", reason: "To process your payment securely" },
                  { party: "WhatsApp Business API", reason: "To send order confirmations and support messages" },
                  { party: "Legal Authorities", reason: "If required by law, court order, or regulatory obligation" },
                ].map(({ party, reason }) => (
                  <li key={party} className="flex items-start gap-3 bg-gray-50 rounded-xl p-3">
                    <div className="w-2 h-2 bg-yellow-400 rounded-full mt-1.5 flex-shrink-0" />
                    <div>
                      <span className="font-semibold text-gray-900">{party}:</span>{" "}
                      <span className="text-gray-600">{reason}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Cookies */}
            <section>
              <h2 className="text-xl font-bold text-dark-green mb-3">Cookies & Local Storage</h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                Our website uses browser local storage (not cookies) to save your cart items and account preferences for a faster checkout experience. This data is stored only on your device and is never transmitted to our servers without your action. You can clear this data at any time through your browser settings.
              </p>
            </section>

            {/* Marketing */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Bell className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Marketing Communications</h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">
                We may send you promotional messages via WhatsApp or email about new products, offers, and farm updates. You can opt out at any time by replying "STOP" to any WhatsApp message or by emailing us at <a href="mailto:contact@milkcrop.in" className="text-green-700 underline font-medium">contact@milkcrop.in</a>. We will never send unsolicited spam.
              </p>
            </section>

            {/* Your Rights */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <UserX className="w-4 h-4 text-yellow-600" />
                </div>
                <h2 className="text-xl font-bold text-dark-green">Your Rights</h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">You have the right to:</p>
              <ul className="space-y-2 text-sm">
                {[
                  "Access the personal data we hold about you",
                  "Request correction of inaccurate or incomplete data",
                  "Request deletion of your personal data (subject to legal obligations)",
                  "Opt out of marketing communications at any time",
                  "Lodge a complaint with the relevant data protection authority",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full mt-2 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-gray-600 mt-3">To exercise any of these rights, email us at <a href="mailto:contact@milkcrop.in" className="text-green-700 underline font-medium">contact@milkcrop.in</a>.</p>
            </section>

            {/* Changes */}
            <section>
              <h2 className="text-xl font-bold text-dark-green mb-3">Changes to This Policy</h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated "Last updated" date. Continued use of our website after changes constitutes acceptance of the revised policy.
              </p>
            </section>

            {/* Contact */}
            <section className="bg-dark-green rounded-2xl p-6 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Mail className="w-5 h-5 text-yellow-400" />
                <p className="text-white font-semibold">Privacy Concerns?</p>
              </div>
              <p className="text-green-300 text-sm mb-4">Reach out to our team — we take your privacy seriously and will respond within 2 business days.</p>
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
