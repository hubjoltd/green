import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, X, FileText, ExternalLink, Loader2, FlaskConical, Upload, Link, ImageIcon, Pencil } from "lucide-react";
import { toast } from "sonner";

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

interface ReportForm {
  title: string;
  description: string;
  fileUrl: string;
  labLogoUrl: string;
  testDate: string;
  issuedBy: string;
}

const defaultForm: ReportForm = { title: "", description: "", fileUrl: "", labLogoUrl: "", testDate: "", issuedBy: "" };

function useLabReports() {
  const [reports, setReports] = useState<LabReport[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/api/lab-reports`);
      if (r.ok) setReports(await r.json());
    } finally {
      setLoading(false);
    }
  };

  return { reports, loading, load, setReports };
}

function ReportFormModal({
  mode,
  form,
  setForm,
  onClose,
  onSubmit,
  saving,
}: {
  mode: "add" | "edit";
  form: ReportForm;
  setForm: React.Dispatch<React.SetStateAction<ReportForm>>;
  onClose: () => void;
  onSubmit: () => void;
  saving: boolean;
}) {
  const [fileMode, setFileMode] = useState<"upload" | "url">(form.fileUrl ? "url" : "upload");
  const [uploading, setUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>(form.fileUrl && !form.fileUrl.startsWith("http") ? form.fileUrl.split("/").pop() || "" : "");
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: fd });
      if (!res.ok) throw new Error((await res.json()).error || "Upload failed");
      const { url } = await res.json();
      setForm((f) => ({ ...f, fileUrl: url }));
      setUploadedFileName(file.name);
      toast.success("File uploaded!");
    } catch (e: any) {
      toast.error(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: fd });
      if (!res.ok) throw new Error((await res.json()).error || "Upload failed");
      const { url } = await res.json();
      setForm((f) => ({ ...f, labLogoUrl: url }));
      setLogoPreview(URL.createObjectURL(file));
      toast.success("Lab logo uploaded!");
    } catch (e: any) {
      toast.error(e.message || "Logo upload failed");
    } finally {
      setLogoUploading(false);
    }
  };

  const currentLogoSrc = logoPreview || form.labLogoUrl;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-dark-green">{mode === "add" ? "Add Lab Report" : "Edit Lab Report"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl"><X className="w-5 h-5" /></button>
        </div>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Report Title *</label>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. A2 Bilona Gir Cow Ghee - FSSAI Lab Test"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Brief description of what this report covers..."
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
            />
          </div>

          {/* Report File */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Report File *</label>
            <div className="flex gap-2 mb-3">
              {(["upload", "url"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setFileMode(m); setForm((f) => ({ ...f, fileUrl: "" })); setUploadedFileName(""); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    fileMode === m ? "bg-dark-green text-white border-dark-green" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {m === "upload" ? <Upload className="w-3 h-3" /> : <Link className="w-3 h-3" />}
                  {m === "upload" ? "Upload File" : "Paste URL"}
                </button>
              ))}
            </div>

            {fileMode === "upload" ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }}
                />
                {uploadedFileName || form.fileUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-xl">
                    <FileText className="w-5 h-5 text-green-700 flex-shrink-0" />
                    <span className="text-sm text-green-800 font-medium flex-1 truncate">{uploadedFileName || "Existing file"}</span>
                    <button type="button" onClick={() => { setUploadedFileName(""); setForm((f) => ({ ...f, fileUrl: "" })); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-gray-400 hover:text-red-500">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 hover:border-yellow-400 rounded-xl py-6 transition-all disabled:opacity-60"
                  >
                    {uploading ? <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" /> : <Upload className="w-6 h-6 text-gray-400" />}
                    <span className="text-sm text-gray-500 font-medium">{uploading ? "Uploading..." : "Click to upload PDF or image"}</span>
                    <span className="text-xs text-gray-400">PDF, JPG, PNG, WebP — up to 20MB</span>
                  </button>
                )}
              </div>
            ) : (
              <div>
                <input
                  value={form.fileUrl}
                  onChange={(e) => setForm((f) => ({ ...f, fileUrl: e.target.value }))}
                  placeholder="https://... (PDF or image link)"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
                />
                <p className="text-xs text-gray-400 mt-1">Paste a public link from Google Drive, Dropbox, or any cloud storage</p>
              </div>
            )}
          </div>

          {/* Lab Logo Upload */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Lab Logo <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <p className="text-xs text-gray-400 mb-2">Upload the logo of the testing laboratory — shown on the report card</p>
            <input
              ref={logoInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.svg"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleLogoUpload(f); }}
            />
            {currentLogoSrc ? (
              <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <img src={currentLogoSrc} alt="Lab logo" className="w-12 h-12 object-contain rounded-lg border border-blue-100 bg-white" />
                <span className="text-sm text-blue-800 font-medium flex-1">Lab logo set</span>
                <button
                  type="button"
                  onClick={() => { setLogoPreview(""); setForm((f) => ({ ...f, labLogoUrl: "" })); if (logoInputRef.current) logoInputRef.current.value = ""; }}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                disabled={logoUploading}
                className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-blue-200 hover:border-blue-400 rounded-xl py-4 transition-all disabled:opacity-60 text-blue-500"
              >
                {logoUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
                <span className="text-sm font-medium">{logoUploading ? "Uploading logo..." : "Upload Lab Logo"}</span>
              </button>
            )}
          </div>

          {/* Date + Issued By */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Test Date</label>
              <input
                type="date"
                value={form.testDate}
                onChange={(e) => setForm((f) => ({ ...f, testDate: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Issued By</label>
              <input
                value={form.issuedBy}
                onChange={(e) => setForm((f) => ({ ...f, issuedBy: e.target.value }))}
                placeholder="e.g. MACANA Analytical Lab"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 bg-dark-green text-white font-bold py-3 rounded-xl hover:bg-green-800 transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === "add" ? <Plus className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
            {saving ? (mode === "add" ? "Adding..." : "Saving...") : mode === "add" ? "Add Report" : "Save Changes"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function AdminLabReports() {
  const { reports, loading, load, setReports } = useLabReports();
  const [showAdd, setShowAdd] = useState(false);
  const [editingReport, setEditingReport] = useState<LabReport | null>(null);
  const [addForm, setAddForm] = useState<ReportForm>(defaultForm);
  const [editForm, setEditForm] = useState<ReportForm>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!addForm.title.trim() || !addForm.fileUrl.trim()) { toast.error("Title and File URL are required"); return; }
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/lab-reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setReports((prev) => [created, ...prev]);
      setAddForm(defaultForm);
      setShowAdd(false);
      toast.success("Lab report added!");
    } catch {
      toast.error("Failed to add lab report");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (report: LabReport) => {
    setEditForm({
      title: report.title,
      description: report.description || "",
      fileUrl: report.fileUrl,
      labLogoUrl: report.labLogoUrl || "",
      testDate: report.testDate || "",
      issuedBy: report.issuedBy || "",
    });
    setEditingReport(report);
  };

  const handleEdit = async () => {
    if (!editingReport) return;
    if (!editForm.title.trim() || !editForm.fileUrl.trim()) { toast.error("Title and File URL are required"); return; }
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/lab-reports/${editingReport.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditingReport(null);
      toast.success("Lab report updated!");
    } catch {
      toast.error("Failed to update lab report");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this lab report?")) return;
    setDeletingId(id);
    try {
      await fetch(`${BASE}/api/lab-reports/${id}`, { method: "DELETE" });
      setReports((prev) => prev.filter((r) => r.id !== id));
      toast.success("Report deleted");
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <FlaskConical className="w-7 h-7 text-yellow-400" />
          <div>
            <h1 className="text-3xl font-bold text-white">Lab Reports</h1>
            <p className="text-green-300 text-sm">{reports.length} report{reports.length !== 1 ? "s" : ""} published</p>
          </div>
        </div>
        <button
          onClick={() => { setAddForm(defaultForm); setShowAdd(true); }}
          className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-5 py-2.5 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Report
        </button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <ReportFormModal
            mode="add"
            form={addForm}
            setForm={setAddForm}
            onClose={() => { setShowAdd(false); setAddForm(defaultForm); }}
            onSubmit={handleAdd}
            saving={saving}
          />
        )}
        {editingReport && (
          <ReportFormModal
            mode="edit"
            form={editForm}
            setForm={setEditForm}
            onClose={() => setEditingReport(null)}
            onSubmit={handleEdit}
            saving={saving}
          />
        )}
      </AnimatePresence>

      {loading ? (
        <div className="bg-white rounded-2xl h-64 animate-pulse" />
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center shadow-sm border border-gray-100">
          <FlaskConical className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No lab reports yet</p>
          <p className="text-gray-400 text-sm mt-1">Add your first lab test report to build customer trust</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3 text-left">Report</th>
                <th className="px-5 py-3 text-left">Lab Logo</th>
                <th className="px-5 py-3 text-left">Issued By</th>
                <th className="px-5 py-3 text-left">Test Date</th>
                <th className="px-5 py-3 text-left">Uploaded</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4 text-green-700" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900 text-sm">{report.title}</div>
                        {report.description && <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">{report.description}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {report.labLogoUrl ? (
                      <img src={report.labLogoUrl} alt="Lab logo" className="w-10 h-10 object-contain rounded-lg border border-gray-100 bg-gray-50" />
                    ) : (
                      <span className="text-xs text-gray-400 italic">No logo</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">{report.issuedBy || "—"}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    {report.testDate ? new Date(report.testDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-400">
                    {report.createdAt ? new Date(report.createdAt).toLocaleDateString("en-IN") : "—"}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <a href={report.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-3 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-xs font-semibold" title="View Report">
                        <ExternalLink className="w-3.5 h-3.5" /> View
                      </a>
                      <button onClick={() => openEdit(report)} className="flex items-center gap-1 px-3 py-1.5 text-amber-600 hover:bg-amber-50 border border-amber-200 rounded-lg transition-colors text-xs font-semibold">
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(report.id)}
                        disabled={deletingId === report.id}
                        className="flex items-center gap-1 px-3 py-1.5 text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors text-xs font-semibold disabled:opacity-50"
                      >
                        {deletingId === report.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        {deletingId === report.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
