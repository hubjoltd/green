import { Router } from "express";
import { getSetting } from "./settings";
import { getShippingRates, trackShipment, createShipment } from "../services/fship";

const router = Router();

const FSHIP_BASE = "https://capi.fship.in";

async function rawFshipRequest(method: string, path: string, body?: unknown) {
  const clientKey = process.env.FSHIP_CLIENT_KEY || await getSetting("fship_client_key") || "";
  const requestBody = body ? JSON.stringify(body, null, 2) : undefined;
  const url = `${FSHIP_BASE}${path}`;

  const headers = {
    "signature": `bearer ${clientKey}`,
    "Content-Type": "application/json",
    "Accept": "application/json",
  };

  let responseText = "";
  let responseStatus = 0;
  let responseData: unknown = null;

  try {
    const res = await fetch(url, {
      method,
      headers,
      ...(requestBody ? { body: requestBody } : {}),
    });
    responseStatus = res.status;
    responseText = await res.text();
    try { responseData = JSON.parse(responseText); } catch { responseData = responseText; }
  } catch (err: unknown) {
    responseData = { error: err instanceof Error ? err.message : String(err) };
  }

  return {
    request: {
      method,
      url,
      headers: { ...headers, signature: `bearer ${"*".repeat(8)}` },
      body: body ?? null,
    },
    response: {
      status: responseStatus,
      data: responseData,
    },
  };
}

// GET /admin/fship/connection — connection + config status
router.get("/admin/fship/connection", async (_req, res) => {
  const clientKey = process.env.FSHIP_CLIENT_KEY || await getSetting("fship_client_key") || "";
  const warehouseId = process.env.FSHIP_WAREHOUSE_ID || await getSetting("fship_warehouse_id") || "";
  res.json({
    configured: !!clientKey,
    clientKeyMasked: clientKey ? `${clientKey.slice(0, 4)}${"*".repeat(Math.max(0, clientKey.length - 8))}${clientKey.slice(-4)}` : null,
    warehouseId: warehouseId || null,
    baseUrl: FSHIP_BASE,
  });
});

// POST /admin/fship/test-rate — test rate calculator
router.post("/admin/fship/test-rate", async (req, res) => {
  const { originPincode = "400001", destinationPincode = "110001", weightKg = 1.0, cod = false } = req.body ?? {};
  const body = {
    origin_pincode: originPincode,
    destination_pincode: destinationPincode,
    shipment_weight: weightKg,
    payment_mode: cod ? 1 : 2,
  };
  const result = await rawFshipRequest("POST", "/api/ratecalculator", body);
  res.json(result);
});

// POST /admin/fship/test-track — test tracking by AWB
router.post("/admin/fship/test-track", async (req, res) => {
  const { awb } = req.body ?? {};
  if (!awb) return res.status(400).json({ error: "AWB code required" });
  const body = { waybill: awb };
  const result = await rawFshipRequest("POST", "/api/trackinghistory", body);
  res.json(result);
});

// POST /admin/fship/test-summary — test shipment summary
router.post("/admin/fship/test-summary", async (req, res) => {
  const { awb } = req.body ?? {};
  if (!awb) return res.status(400).json({ error: "AWB code required" });
  const body = { waybill: awb };
  const result = await rawFshipRequest("POST", "/api/shipmentsummary", body);
  res.json(result);
});

// POST /admin/fship/test-create — test create shipment with dummy data
router.post("/admin/fship/test-create", async (req, res) => {
  const warehouseId = Number(process.env.FSHIP_WAREHOUSE_ID || await getSetting("fship_warehouse_id") || "0");
  const body = {
    customer_Name: "Test Customer",
    customer_Mobile: "9876543210",
    customer_Emailid: "test@milkcrop.in",
    customer_Address: "123 Test Street, Test Nagar",
    customer_Address_Type: "Home",
    customer_PinCode: req.body?.pincode ?? "110001",
    customer_City: req.body?.city ?? "New Delhi",
    orderId: `MILKCROP-TEST-${Date.now()}`,
    invoice_Number: `INV-TEST-${Date.now()}`,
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
    pick_Address_ID: warehouseId,
    products: [
      {
        productName: "A2 Cow Ghee 1L (TEST - DO NOT SHIP)",
        unitPrice: 875,
        quantity: 1,
        productCategory: "Food & Grocery",
        hsnCode: "15020090",
        sku: "GHEE-A2-COW-1L-TEST",
        taxRate: 0,
        productDiscount: 0,
      },
    ],
  };
  const result = await rawFshipRequest("POST", "/api/createforwardorder", body);
  res.json({ ...result, warning: "This was a TEST call. If order was created, cancel it in Fship dashboard." });
});

export default router;
