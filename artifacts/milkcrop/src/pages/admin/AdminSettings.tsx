import { useState, useEffect, useRef } from "react";
import { Save, Loader2, CheckCircle, Eye, EyeOff, Settings, Truck, CreditCard, ImageIcon, Upload, X, Image } from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

interface SettingsData {
  easebuzz_merchant_key?: string;
  easebuzz_salt?: string;
  easebuzz_mode?: string;
  fship_api_key?: string;
  fship_base_url?: string;
  logo_url?: string;
  banner_url?: string;
}

function FieldInput({
  label, value, onChange, placeholder, secret = false, hint,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; secret?: boolean; hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type={secret && !show ? "password" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 pr-10"
        />
        {secret && (
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function ImageUploadField({ label, hint, value, onChange }: {
  label: string; hint: string; value: string; onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.url);
      toast.success("Image uploaded successfully");
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const resolvedSrc = value
    ? value.startsWith("/api/files/") ? `${BASE}${value}` : value
    : null;

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
      <div
        className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-yellow-400 transition-colors cursor-pointer"
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => fileRef.current?.click()}
      >
        {resolvedSrc ? (
          <div className="relative inline-block">
            <img src={resolvedSrc} alt={label} className="max-h-28 max-w-full rounded-lg object-contain mx-auto" />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange(""); }}
              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="py-4">
            {uploading ? (
              <Loader2 className="w-8 h-8 text-yellow-400 animate-spin mx-auto mb-2" />
            ) : (
              <Upload className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            )}
            <p className="text-sm text-gray-400">{uploading ? "Uploading…" : "Click or drag image here"}</p>
            <p className="text-xs text-gray-300 mt-0.5">JPG, PNG, WebP — max 20 MB</p>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
      </div>
      <p className="text-xs text-gray-400 mt-1">{hint}</p>
    </div>
  );
}

export default function AdminSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState<SettingsData>({
    easebuzz_merchant_key: "",
    easebuzz_salt: "",
    easebuzz_mode: "test",
    fship_api_key: "",
    fship_base_url: "",
    logo_url: "",
    banner_url: "",
  });

  useEffect(() => {
    fetch(`${BASE}/api/settings`)
      .then((r) => r.json())
      .then((data) => {
        setForm({
          easebuzz_merchant_key: data.easebuzz_merchant_key ?? "",
          easebuzz_salt: data.easebuzz_salt ?? "",
          easebuzz_mode: data.easebuzz_mode || "test",
          fship_api_key: data.fship_api_key ?? "",
          fship_base_url: data.fship_base_url ?? "",
          logo_url: data.logo_url ?? "",
          banner_url: data.banner_url ?? "",
        });
      })
      .catch(() => toast.error("Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`${BASE}/api/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success("Settings saved successfully!");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof SettingsData) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  if (loading) {
    return (
      <div className="p-8">
        <div className="h-64 bg-white rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-2">
        <Settings className="w-7 h-7 text-yellow-400" />
        <h1 className="text-3xl font-bold text-white">Settings</h1>
      </div>
      <p className="text-green-300 mb-8 text-sm">Configure branding, payment gateway and shipping</p>

      <div className="space-y-6">

        {/* Branding */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-yellow-100 rounded-xl flex items-center justify-center">
              <Image className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Branding</h2>
              <p className="text-xs text-gray-500">Upload your logo and hero banner image for the storefront</p>
            </div>
          </div>

          <div className="space-y-5">
            <ImageUploadField
              label="Logo"
              hint="Shown in the top navbar. Recommended: square image, at least 200×200px."
              value={form.logo_url ?? ""}
              onChange={set("logo_url")}
            />
            <ImageUploadField
              label="Hero Banner Image"
              hint="Shown as the first slide on the homepage hero section. Recommended: 1280×640px or wider."
              value={form.banner_url ?? ""}
              onChange={set("banner_url")}
            />
          </div>
        </div>

        {/* Easebuzz */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Easebuzz — Payment Gateway</h2>
              <p className="text-xs text-gray-500">Enables UPI, Card, and NetBanking at checkout</p>
            </div>
          </div>

          <div className="space-y-4">
            <FieldInput label="Merchant Key" value={form.easebuzz_merchant_key ?? ""} onChange={set("easebuzz_merchant_key")} placeholder="Your Easebuzz merchant key" secret hint="Found in your Easebuzz dashboard → Account Details" />
            <FieldInput label="Salt (API Secret)" value={form.easebuzz_salt ?? ""} onChange={set("easebuzz_salt")} placeholder="Your Easebuzz salt key" secret hint="Used to generate payment hash — keep this confidential" />
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Mode</label>
              <div className="flex gap-3">
                {["test", "live"].map((m) => (
                  <button key={m} onClick={() => set("easebuzz_mode")(m)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize border-2 transition-all ${
                      form.easebuzz_mode === m
                        ? m === "live" ? "border-green-600 bg-green-50 text-green-700" : "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}>
                    {m === "live" ? "🟢 Live" : "🔵 Test"}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-1">Use Test mode while testing, switch to Live before going live</p>
            </div>
          </div>
        </div>

        {/* fship */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center">
              <Truck className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">fship — Shipping & Logistics</h2>
              <p className="text-xs text-gray-500">Auto-creates shipments when orders are placed</p>
            </div>
          </div>

          <div className="space-y-4">
            <FieldInput label="API Key" value={form.fship_api_key ?? ""} onChange={set("fship_api_key")} placeholder="Your fship API key" secret hint="Found in your fship dashboard → API Settings. Whitelist this server's IP for it to work." />
            <FieldInput label="API Base URL (optional)" value={form.fship_base_url ?? ""} onChange={set("fship_base_url")} placeholder="https://api.fship.in/public/api" hint="Leave blank to use the default fship API endpoint" />
          </div>

          <div className="mt-4 bg-amber-50 rounded-xl p-3 text-xs text-amber-700 border border-amber-100">
            <strong>Important:</strong> After adding your fship API key, go to your fship dashboard → Settings → API Whitelist and add this server's IP address. Otherwise, shipment creation will fail.
          </div>
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          className={`w-full flex items-center justify-center gap-2 font-bold py-4 rounded-2xl transition-all ${
            saved ? "bg-green-500 text-white" : "bg-yellow-400 hover:bg-yellow-300 text-gray-900"
          } disabled:opacity-60`}
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : saved ? <CheckCircle className="w-5 h-5" /> : <Save className="w-5 h-5" />}
          {saving ? "Saving..." : saved ? "Saved!" : "Save Settings"}
        </button>

        <p className="text-center text-xs text-green-400">Settings are stored securely in the database. Sensitive values like keys and salts are masked when displayed.</p>
      </div>
    </div>
  );
}
