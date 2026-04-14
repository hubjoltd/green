import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck, FlaskConical, Building2, Calendar,
  ZoomIn, X, Award, Droplets, Zap, Flame
} from "lucide-react";

import buffaloReport from "@assets/IMG-20260406-WA0010_1776172413258.jpg";
import cowReport     from "@assets/IMG-20260406-WA0011_1776172413352.jpg";

const REPORTS = [
  {
    id: 1,
    tag: "MCAL/2026/1169-A",
    title: "A2 Buffalo Ghee",
    subtitle: "100 gm sample — Bilona Method",
    color: "from-amber-700 to-amber-900",
    accent: "#b45309",
    accentLight: "#fef3c7",
    emoji: "🐃",
    image: buffaloReport,
    lab: "Macana Analytical Laboratory Pvt. Ltd.",
    certifications: ["ISO 9001:2015", "ISO 45001:2018", "NABL Accredited"],
    issued: "06 April 2026",
    completeDate: "20 March 2026",
    stats: [
      { icon: <Zap className="w-4 h-4" />, label: "Energy", value: "900", unit: "kcal/100g", limit: "880–905", pass: true },
      { icon: <Droplets className="w-4 h-4" />, label: "Total Fat", value: "99.8", unit: "g/100g", limit: "≥ 99.0", pass: true },
      { icon: <Flame className="w-4 h-4" />, label: "Saturated Fat", value: "68.0", unit: "g/100g", limit: "65–75", pass: true },
      { icon: <Award className="w-4 h-4" />, label: "Trans Fat", value: "4.0", unit: "g/100g", limit: "< 5.0", pass: true },
    ],
    nutrients: [
      { label: "Cholesterol", value: "275", unit: "mg/100g", limit: "< 300" },
      { label: "Moisture", value: "0.2", unit: "g/100g", limit: "≤ 0.5" },
      { label: "Vitamin A", value: "600", unit: "µg/100g", limit: "≥ 500" },
      { label: "Vitamin D", value: "1.2", unit: "µg/100g", limit: "—" },
      { label: "Vitamin E", value: "2.0", unit: "mg/100g", limit: "—" },
      { label: "Ash Content", value: "0.0", unit: "g/100g", limit: "< 0.1" },
    ],
  },
  {
    id: 2,
    tag: "MCAL/2026/1169-B",
    title: "A2 Cow Ghee",
    subtitle: "100 gm sample — Bilona Method",
    color: "from-green-700 to-green-900",
    accent: "#15803d",
    accentLight: "#dcfce7",
    emoji: "🐄",
    image: cowReport,
    lab: "Macana Analytical Laboratory Pvt. Ltd.",
    certifications: ["ISO 9001:2015", "ISO 45001:2018", "NABL Accredited"],
    issued: "06 April 2026",
    completeDate: "20 March 2026",
    stats: [
      { icon: <Zap className="w-4 h-4" />, label: "Energy", value: "897", unit: "kcal/100g", limit: "880–900", pass: true },
      { icon: <Droplets className="w-4 h-4" />, label: "Total Fat", value: "99.7", unit: "g/100g", limit: "≥ 99.0", pass: true },
      { icon: <Flame className="w-4 h-4" />, label: "Saturated Fat", value: "65.0", unit: "g/100g", limit: "60–70", pass: true },
      { icon: <Award className="w-4 h-4" />, label: "Trans Fat", value: "3.0", unit: "g/100g", limit: "< 5.0", pass: true },
    ],
    nutrients: [
      { label: "Cholesterol", value: "250", unit: "mg/100g", limit: "≤ 300" },
      { label: "Moisture", value: "0.3", unit: "g/100g", limit: "≤ 0.5" },
      { label: "Vitamin A", value: "700", unit: "µg/100g", limit: "≥ 600" },
      { label: "Vitamin D", value: "1.5", unit: "µg/100g", limit: "—" },
      { label: "Vitamin E", value: "2.5", unit: "mg/100g", limit: "—" },
      { label: "Ash Content", value: "0.0", unit: "g/100g", limit: "< 0.1" },
    ],
  },
];

export default function LabReports() {
  const [lightbox, setLightbox] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-white pt-24 pb-20">
      <div className="max-w-5xl mx-auto px-4">

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-semibold mb-5">
            <FlaskConical className="w-4 h-4" />
            NABL Accredited · Third-Party Verified
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-[#0e3320] mb-4 leading-tight">
            Lab Test Reports
          </h1>
          <p className="text-gray-600 max-w-xl mx-auto text-base leading-relaxed">
            Every batch of Milk Crop Ghee is independently tested by{" "}
            <span className="font-semibold text-[#0e3320]">Macana Analytical Laboratory Pvt. Ltd.</span>{" "}
            — NABL Accredited &amp; ISO 9001 certified. Full reports published here.
          </p>
        </motion.div>

        {/* ── Trust badges ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-14"
        >
          {[
            { icon: "🏛️", title: "FSSAI Compliant", sub: "Food safety verified" },
            { icon: "🔬", title: "NABL Accredited", sub: "Govt. approved lab" },
            { icon: "🛡️", title: "ISO 9001:2015", sub: "Quality management" },
            { icon: "✅", title: "100% Transparent", sub: "All reports public" },
          ].map(({ icon, title, sub }) => (
            <div key={title} className="bg-white rounded-2xl p-4 text-center shadow-sm border border-amber-100">
              <div className="text-2xl mb-1.5">{icon}</div>
              <div className="font-bold text-[#0e3320] text-xs">{title}</div>
              <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
            </div>
          ))}
        </motion.div>

        {/* ── Report Cards ── */}
        <div className="flex flex-col gap-10">
          {REPORTS.map((report, i) => (
            <motion.div
              key={report.id}
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.12 }}
              className="bg-white rounded-3xl shadow-lg border border-amber-100 overflow-hidden"
            >
              {/* Card header */}
              <div className={`bg-gradient-to-r ${report.color} px-6 py-5 flex items-center justify-between flex-wrap gap-3`}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{report.emoji}</span>
                  <div>
                    <div className="text-white font-black text-xl leading-tight">{report.title}</div>
                    <div className="text-white/70 text-xs mt-0.5">{report.subtitle}</div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">
                    Reg. No: {report.tag}
                  </span>
                  <div className="flex items-center gap-1.5 text-white/70 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-300" />
                    All parameters within FSSAI/BIS limits
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="flex flex-col md:flex-row gap-6">

                  {/* Left — report image */}
                  <div className="md:w-64 flex-shrink-0">
                    <div
                      className="relative rounded-2xl overflow-hidden border-2 border-amber-100 cursor-zoom-in group"
                      onClick={() => setLightbox(report.image)}
                    >
                      <img
                        src={report.image}
                        alt={`${report.title} MCAL Lab Report`}
                        className="w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                        <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Tap to zoom
                      </div>
                    </div>

                    {/* Lab info */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-start gap-1.5 text-xs text-gray-500">
                        <Building2 className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-gray-400" />
                        {report.lab}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Calendar className="w-3.5 h-3.5 flex-shrink-0 text-gray-400" />
                        Issued: {report.issued}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {report.certifications.map(c => (
                          <span key={c} className="text-[10px] bg-green-50 text-green-700 font-semibold px-2 py-0.5 rounded-full border border-green-200">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right — key stats + nutrients */}
                  <div className="flex-1 min-w-0">

                    {/* Key stats */}
                    <div className="grid grid-cols-2 gap-3 mb-5">
                      {report.stats.map(s => (
                        <div
                          key={s.label}
                          className="rounded-2xl p-4 border flex items-start gap-3"
                          style={{ background: report.accentLight, borderColor: report.accent + "33" }}
                        >
                          <div className="mt-0.5" style={{ color: report.accent }}>{s.icon}</div>
                          <div>
                            <div className="text-xs text-gray-500 font-medium">{s.label}</div>
                            <div className="text-xl font-black" style={{ color: report.accent }}>
                              {s.value}
                              <span className="text-xs font-semibold ml-1 text-gray-500">{s.unit}</span>
                            </div>
                            <div className="flex items-center gap-1 mt-1">
                              <ShieldCheck className="w-3 h-3 text-green-600" />
                              <span className="text-[10px] text-green-700 font-semibold">
                                Limit: {s.limit}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Nutrients table */}
                    <div className="rounded-2xl border border-gray-100 overflow-hidden">
                      <div className="bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-500 uppercase tracking-wide grid grid-cols-3">
                        <span>Parameter</span>
                        <span className="text-center">Result</span>
                        <span className="text-right">FSSAI Limit</span>
                      </div>
                      {report.nutrients.map((n, idx) => (
                        <div
                          key={n.label}
                          className={`grid grid-cols-3 px-4 py-2.5 text-sm items-center ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                        >
                          <span className="font-medium text-gray-700">{n.label}</span>
                          <span className="text-center font-bold text-[#0e3320]">
                            {n.value}
                            <span className="text-xs font-normal text-gray-400 ml-1">{n.unit}</span>
                          </span>
                          <span className="text-right text-xs text-gray-500">{n.limit}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-green-700 font-semibold bg-green-50 rounded-xl px-4 py-2.5 border border-green-200">
                      <ShieldCheck className="w-4 h-4" />
                      Zero Additives · Zero Preservatives · Zero Carbohydrates · Zero Added Sugars
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── Bottom CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-14 bg-[#0e3320] rounded-3xl p-8 text-center"
        >
          <div className="text-3xl mb-3">🌿</div>
          <h2 className="text-2xl font-black text-white mb-2">Pure. Tested. Guaranteed.</h2>
          <p className="text-green-300 text-sm mb-6 max-w-md mx-auto">
            We believe in complete transparency. Questions about our testing process? We're happy to share more.
          </p>
          <a
            href="https://wa.me/918096669552?text=Hi! I have a question about your lab test reports."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#25D366] text-white font-bold px-8 py-3 rounded-full hover:bg-green-500 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Ask Us on WhatsApp
          </a>
        </motion.div>
      </div>

      {/* ── Lightbox ── */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            key="lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.88, opacity: 0 }}
              transition={{ type: "spring", damping: 22, stiffness: 300 }}
              className="relative max-w-2xl w-full max-h-[90vh]"
              onClick={e => e.stopPropagation()}
            >
              <img
                src={lightbox}
                alt="Lab Report"
                className="w-full h-auto max-h-[85vh] object-contain rounded-2xl shadow-2xl"
              />
              <button
                onClick={() => setLightbox(null)}
                className="absolute -top-3 -right-3 w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
