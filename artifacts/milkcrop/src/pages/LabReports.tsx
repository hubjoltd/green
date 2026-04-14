import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Calendar, Building2, ShieldCheck, FlaskConical } from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface LabReport {
  id: number;
  title: string;
  description?: string | null;
  fileUrl: string;
  labLogoUrl?: string | null;
  testDate?: string | null;
  issuedBy?: string | null;
  createdAt?: string | null;
}

export default function LabReports() {
  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BASE}/api/lab-reports`)
      .then((r) => r.json())
      .then(setReports)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-amber-50 pt-24 pb-20">
      <div className="max-w-5xl mx-auto px-4">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <FlaskConical className="w-4 h-4" />
            Third-Party Verified
          </div>
          <h1 className="text-4xl font-black text-dark-green mb-4">Lab Test Reports</h1>
          <p className="text-gray-600 max-w-xl mx-auto text-base leading-relaxed">
            Every batch of Milk Crop Ghee is tested by FSSAI-certified independent laboratories. We publish all our reports here — because purity should be proven, not just promised.
          </p>
        </motion.div>

        {/* Trust badges */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-12">
          {[
            { icon: "🏛️", title: "FSSAI Certified", sub: "Food safety compliant" },
            { icon: "🔬", title: "3rd Party Tested", sub: "Independent labs only" },
            { icon: "✅", title: "100% Transparent", sub: "All reports public" },
          ].map(({ icon, title, sub }) => (
            <div key={title} className="bg-white rounded-2xl p-5 text-center shadow-sm border border-amber-100">
              <div className="text-2xl mb-2">{icon}</div>
              <div className="font-bold text-dark-green text-sm">{title}</div>
              <div className="text-xs text-gray-500 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        {/* Reports grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-white rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-20">
            <FlaskConical className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-400 mb-2">Reports Coming Soon</h2>
            <p className="text-gray-400">Our lab reports will be published here shortly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reports.map((report, i) => (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100 hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0 bg-white">
                    <img
                      src={
                        report.labLogoUrl
                          ? report.labLogoUrl
                          : report.title?.toLowerCase().includes("buffalo")
                          ? `${BASE}/a2-buffalo-ghee.jpg`
                          : report.title?.toLowerCase().includes("cow") || report.title?.toLowerCase().includes("gir")
                          ? `${BASE}/a2-cow-ghee-2.jpg`
                          : `${BASE}/milkcrop-logo.jpg`
                      }
                      alt={report.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-dark-green text-base leading-snug">{report.title}</h3>
                      <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    </div>

                    {report.description && (
                      <p className="text-sm text-gray-600 mt-1 leading-relaxed">{report.description}</p>
                    )}

                    <div className="flex flex-wrap gap-3 mt-3">
                      {report.issuedBy && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Building2 className="w-3.5 h-3.5 text-gray-400" />
                          {report.issuedBy}
                        </div>
                      )}
                      {report.testDate && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {new Date(report.testDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <a
                  href={report.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 flex items-center justify-center gap-2 w-full py-3 rounded-2xl border-2 border-dark-green text-dark-green font-bold text-sm hover:bg-dark-green hover:text-white transition-all group-hover:bg-dark-green group-hover:text-white"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Full Report
                </a>
              </motion.div>
            ))}
          </div>
        )}

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-16 bg-dark-green rounded-3xl p-8 text-center"
        >
          <div className="text-3xl mb-3">🌿</div>
          <h2 className="text-2xl font-black text-white mb-2">Pure. Tested. Guaranteed.</h2>
          <p className="text-green-300 text-sm mb-6 max-w-md mx-auto">
            We believe in complete transparency. Questions about our testing process? We're happy to talk.
          </p>
          <a
            href="https://wa.me/918096669552?text=Hi! I have a question about your lab test reports."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#25D366] text-white font-bold px-8 py-3 rounded-full hover:bg-green-500 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Ask Us on WhatsApp
          </a>
        </motion.div>
      </div>
    </div>
  );
}
