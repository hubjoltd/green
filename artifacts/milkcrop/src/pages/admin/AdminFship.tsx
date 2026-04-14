import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Copy, Check, Play, RefreshCw, Truck, MapPin, Package, FileSearch, AlertTriangle, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

type ConnectionStatus = {
  configured: boolean;
  clientKeyMasked: string | null;
  warehouseId: string | null;
  baseUrl: string;
};

type ApiResult = {
  request: { method: string; url: string; headers: Record<string, string>; body: unknown };
  response: { status: number; data: unknown };
  warning?: string;
} | null;

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied!");
  };
  return (
    <button onClick={handleCopy} className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-gray-600 hover:bg-white/10 rounded transition-colors">
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
      {label && <span>{copied ? "Copied!" : label}</span>}
    </button>
  );
}

function JsonPanel({ title, data, statusCode }: { title: string; data: unknown; statusCode?: number }) {
  const json = JSON.stringify(data, null, 2);
  const isError = statusCode && statusCode >= 400;
  return (
    <div className="rounded-xl overflow-hidden">
      <div className={`flex items-center justify-between px-4 py-2 ${isError ? "bg-red-800" : "bg-gray-800"}`}>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-300">{title}</span>
          {statusCode && (
            <span className={`text-xs font-black px-2 py-0.5 rounded-full ${isError ? "bg-red-600 text-white" : "bg-green-700 text-green-100"}`}>
              HTTP {statusCode}
            </span>
          )}
        </div>
        <CopyButton text={json} label="Copy" />
      </div>
      <pre className={`text-xs font-mono p-4 overflow-x-auto max-h-80 overflow-y-auto whitespace-pre-wrap break-all ${isError ? "bg-red-950 text-red-300" : "bg-gray-900 text-green-300"}`}>
        {json}
      </pre>
    </div>
  );
}

function TestSection({
  icon: Icon,
  title,
  subtitle,
  color,
  endpoint,
  buildBody,
  children,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  color: string;
  endpoint: string;
  buildBody: () => Record<string, unknown> | null;
  children: React.ReactNode;
}) {
  const [result, setResult] = useState<ApiResult>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    const body = buildBody();
    if (body === null) return;
    setLoading(true);
    try {
      const res = await fetch(`${BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setResult({ request: { method: "POST", url: `${BASE}${endpoint}`, headers: {}, body }, response: { status: 0, data: { error: String(err) } } });
    } finally {
      setLoading(false);
    }
  };

  const colorMap: Record<string, string> = {
    blue: "bg-blue-600",
    green: "bg-green-600",
    purple: "bg-purple-600",
    orange: "bg-orange-600",
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-sm overflow-hidden">
      <div className={`${colorMap[color] ?? "bg-gray-700"} px-5 py-4 flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <Icon className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-white font-bold">{title}</div>
            <div className="text-white/70 text-xs">{subtitle}</div>
          </div>
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-white text-sm font-semibold transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {loading ? "Running..." : "Run Test"}
        </button>
      </div>

      <div className="p-5 space-y-4">
        {/* Form inputs */}
        <div className="space-y-3">{children}</div>

        {/* Results */}
        {result && (
          <div className="space-y-3 border-t border-gray-100 pt-4">
            {result.warning && (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 rounded-xl">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                {result.warning}
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <JsonPanel title="Request Sent to Fship" data={result.request.body} />
              <JsonPanel
                title="Response from Fship"
                data={result.response.data}
                statusCode={result.response.status}
              />
            </div>
            {/* Full request headers */}
            <details className="text-xs">
              <summary className="cursor-pointer text-gray-400 hover:text-gray-600 font-mono py-1">
                View full request (headers + URL)
              </summary>
              <div className="mt-2">
                <JsonPanel title="Full Request Object" data={{ method: result.request.method, url: result.request.url, headers: result.request.headers, body: result.request.body }} />
              </div>
            </details>
          </div>
        )}

        {!result && (
          <div className="text-center py-6 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
            Click "Run Test" to see live request & response JSON
          </div>
        )}
      </div>
    </motion.div>
  );
}

function InputField({ label, value, onChange, placeholder, type = "text" }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm border-2 border-gray-200 rounded-xl focus:outline-none focus:border-dark-green font-mono"
      />
    </div>
  );
}

export default function AdminFship() {
  const [conn, setConn] = useState<ConnectionStatus | null>(null);

  // Rate calculator state
  const [originPin, setOriginPin] = useState("400001");
  const [destPin, setDestPin] = useState("110001");
  const [weightKg, setWeightKg] = useState("1.0");
  const [codRate, setCodRate] = useState(false);

  // Track state
  const [trackAwb, setTrackAwb] = useState("");
  const [summaryAwb, setSummaryAwb] = useState("");

  // Create order test state
  const [testCity, setTestCity] = useState("New Delhi");
  const [testPincode, setTestPincode] = useState("110001");

  useEffect(() => {
    fetch(`${BASE}/api/admin/fship/connection`)
      .then((r) => r.json())
      .then(setConn)
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Fship API</h1>
        <p className="text-green-200">Live request &amp; response tester for all Fship shipping API calls</p>
      </div>

      {/* Connection status card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-dark-green">Connection Configuration</h2>
          <button
            onClick={() => fetch(`${BASE}/api/admin/fship/connection`).then((r) => r.json()).then(setConn)}
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-dark-green px-2 py-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
        {conn ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-gray-500 mb-1">Status</div>
              <div className={`flex items-center gap-1.5 font-semibold text-sm ${conn.configured ? "text-green-600" : "text-red-500"}`}>
                {conn.configured ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {conn.configured ? "Connected" : "Not Configured"}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Client Key</div>
              <div className="font-mono text-sm text-gray-700 break-all">{conn.clientKeyMasked ?? "—"}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Warehouse ID</div>
              <div className="font-mono text-sm text-gray-700">{conn.warehouseId ?? <span className="text-red-400">Not set</span>}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">API Base URL</div>
              <div className="font-mono text-xs text-gray-600 break-all">{conn.baseUrl}</div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading config...
          </div>
        )}
        {conn && !conn.warehouseId && (
          <div className="mt-3 flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 rounded-xl">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span><strong>Warehouse ID not set.</strong> Shipment creation will fail. Set <code>FSHIP_WAREHOUSE_ID</code> or add it in Admin → Settings → <code>fship_warehouse_id</code>.</span>
          </div>
        )}
        {conn && !conn.configured && (
          <div className="mt-3 flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 text-xs px-3 py-2 rounded-xl">
            <XCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span><strong>API key not configured.</strong> Set <code>FSHIP_CLIENT_KEY</code> environment variable or in Admin → Settings → <code>fship_client_key</code>. Also ensure your server IP is whitelisted in the Fship dashboard.</span>
          </div>
        )}
      </div>

      {/* API Credentials JSON */}
      {conn && (
        <div className="bg-gray-900 rounded-2xl p-5 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-white text-sm">API Credentials (JSON)</h2>
              <p className="text-xs text-gray-400 mt-0.5">Copy these for backend integrations or webhook configs</p>
            </div>
            <CopyButton
              text={JSON.stringify({
                client_key: conn.clientKeyMasked ? "**hidden**" : null,
                warehouse_id: conn.warehouseId ? Number(conn.warehouseId) : null,
                base_url: conn.baseUrl,
              }, null, 2)}
              label="Copy JSON"
            />
          </div>
          <pre className="text-xs text-green-300 font-mono bg-black/40 rounded-xl p-4 overflow-x-auto whitespace-pre-wrap">
{`{
  "client_key": "${conn.clientKeyMasked ?? "not-configured"}",
  "warehouse_id": ${conn.warehouseId ?? "null"},
  "base_url": "${conn.baseUrl}"
}`}
          </pre>
        </div>
      )}

      <div className="space-y-6">

        {/* 1. Rate Calculator */}
        <TestSection
          icon={MapPin}
          title="Rate Calculator"
          subtitle="POST capi.fship.in/api/ratecalculator"
          color="blue"
          endpoint="/api/admin/fship/test-rate"
          buildBody={() => ({
            originPincode: originPin,
            destinationPincode: destPin,
            weightKg: parseFloat(weightKg) || 1.0,
            cod: codRate,
          })}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <InputField label="Origin Pincode" value={originPin} onChange={setOriginPin} placeholder="400001" />
            <InputField label="Destination Pincode" value={destPin} onChange={setDestPin} placeholder="110001" />
            <InputField label="Weight (kg)" value={weightKg} onChange={setWeightKg} placeholder="1.0" type="number" />
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Payment Mode</label>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setCodRate(false)} className={`flex-1 py-2 text-xs font-semibold rounded-lg border-2 transition-colors ${!codRate ? "border-dark-green bg-green-50 text-dark-green" : "border-gray-200 text-gray-500"}`}>Prepaid</button>
                <button onClick={() => setCodRate(true)} className={`flex-1 py-2 text-xs font-semibold rounded-lg border-2 transition-colors ${codRate ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-500"}`}>COD</button>
              </div>
            </div>
          </div>
        </TestSection>

        {/* 2. Tracking History */}
        <TestSection
          icon={Truck}
          title="Tracking History"
          subtitle="POST capi.fship.in/api/trackinghistory"
          color="green"
          endpoint="/api/admin/fship/test-track"
          buildBody={() => {
            if (!trackAwb.trim()) { toast.error("Enter an AWB code"); return null; }
            return { awb: trackAwb.trim() };
          }}
        >
          <InputField label="AWB Code (Waybill Number)" value={trackAwb} onChange={setTrackAwb} placeholder="Enter AWB number from Fship dashboard" />
          <p className="text-xs text-gray-400">The AWB code is saved in each order after shipment is created. Check Admin → Orders → click an order to see the AWB.</p>
        </TestSection>

        {/* 3. Shipment Summary */}
        <TestSection
          icon={FileSearch}
          title="Shipment Summary"
          subtitle="POST capi.fship.in/api/shipmentsummary"
          color="purple"
          endpoint="/api/admin/fship/test-summary"
          buildBody={() => {
            if (!summaryAwb.trim()) { toast.error("Enter an AWB code"); return null; }
            return { awb: summaryAwb.trim() };
          }}
        >
          <InputField label="AWB Code (Waybill Number)" value={summaryAwb} onChange={setSummaryAwb} placeholder="Enter AWB number" />
          <p className="text-xs text-gray-400">Returns current shipment status, weight, dimensions and courier details from Fship.</p>
        </TestSection>

        {/* 4. Create Forward Order (TEST) */}
        <TestSection
          icon={Package}
          title="Create Forward Order (TEST)"
          subtitle="POST capi.fship.in/api/createforwardorder"
          color="orange"
          endpoint="/api/admin/fship/test-create"
          buildBody={() => ({ city: testCity, pincode: testPincode })}
        >
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Test Delivery City" value={testCity} onChange={setTestCity} placeholder="New Delhi" />
            <InputField label="Test Delivery Pincode" value={testPincode} onChange={setTestPincode} placeholder="110001" />
          </div>
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 text-xs px-3 py-2 rounded-xl">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span><strong>Test Only:</strong> This sends a real create-order request to Fship with dummy data. If it succeeds, cancel the test order in your Fship dashboard immediately to avoid shipping charges.</span>
          </div>
        </TestSection>

      </div>

      {/* Static reference: Full request/response schema */}
      <div className="mt-8 bg-white rounded-2xl p-5 shadow-sm">
        <h2 className="font-bold text-dark-green mb-4">Full createforwardorder Request Schema</h2>
        <p className="text-sm text-gray-500 mb-3">This is the complete JSON body sent to Fship when a real order is placed. Fields are populated from customer order data.</p>
        <JsonPanel title="POST capi.fship.in/api/createforwardorder — Request Body" data={{
          customer_Name: "John Doe",
          customer_Mobile: "9876543210",
          customer_Emailid: "john@example.com",
          customer_Address: "123 Main St, Andheri West",
          customer_Address_Type: "Home",
          customer_PinCode: "400053",
          customer_City: "Mumbai",
          orderId: "MILKCROP-42",
          invoice_Number: "INV-42",
          payment_Mode: 2,
          order_Amount: 875,
          tax_Amount: 0,
          extra_Charges: 0,
          total_Amount: 875,
          cod_Amount: 0,
          shipment_Weight: 1.0,
          shipment_Length: 15,
          shipment_Width: 15,
          shipment_Height: 15,
          volumetric_Weight: 0.68,
          pick_Address_ID: "<WAREHOUSE_ID>",
          products: [
            {
              productName: "A2 Cow Ghee 1000ml",
              unitPrice: 875,
              quantity: 1,
              productCategory: "Food & Grocery",
              hsnCode: "15020090",
              sku: "GHEE-A2-COW-GHEE-1000ML",
              taxRate: 0,
              productDiscount: 0,
            },
          ],
        }} />
        <div className="mt-4">
          <h3 className="font-semibold text-gray-700 text-sm mb-2">Expected Fship Success Response</h3>
          <JsonPanel title="Fship Response (Success)" data={{
            status: true,
            waybill: "1234567890",
            apiorderid: 98765,
            response: "Order Created Successfully",
          }} />
        </div>
        <div className="mt-4">
          <h3 className="font-semibold text-gray-700 text-sm mb-2">Fship Error Response (401 — IP not whitelisted)</h3>
          <JsonPanel title="Fship Response (Error)" data={{
            status: false,
            response: "Invalid Signature / Unauthorized. Ensure your server IP is whitelisted in Fship dashboard.",
          }} />
        </div>
      </div>
    </div>
  );
}
