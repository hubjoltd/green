import { getSetting } from "../routes/settings";

const FSHIP_BASE = "https://capi.fship.in";

async function getClientKey(): Promise<string> {
  return process.env.FSHIP_CLIENT_KEY || await getSetting("fship_client_key") || "";
}

async function getWarehouseId(): Promise<number> {
  const stored = process.env.FSHIP_WAREHOUSE_ID || await getSetting("fship_warehouse_id");
  return stored ? Number(stored) : 0;
}

interface ShipmentPayload {
  orderId: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  city: string;
  pincode: string;
  weight: number;
  cod: number;
  total: number;
  items: { productName: string; quantity: number; unitPrice: number }[];
}

interface RatePayload {
  pickupPincode: string;
  deliveryPincode: string;
  weightKg: number;
  cod: boolean;
}

async function fshipRequest(method: string, path: string, body?: unknown) {
  const clientKey = await getClientKey();
  const res = await fetch(`${FSHIP_BASE}${path}`, {
    method,
    headers: {
      "signature": `bearer ${clientKey}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  let data: unknown;
  try { data = JSON.parse(text); } catch { data = text; }

  return { ok: res.ok, status: res.status, data };
}

export async function getShippingRates(payload: RatePayload) {
  try {
    const { ok, data } = await fshipRequest("POST", "/api/ratecalculator", {
      origin_pincode: payload.pickupPincode,
      destination_pincode: payload.deliveryPincode,
      shipment_weight: payload.weightKg,
      payment_mode: payload.cod ? 1 : 2,
    });
    if (!ok) return null;
    return data;
  } catch (err) {
    console.error("[fship] Rate check failed:", err);
    return null;
  }
}

export async function createShipment(payload: ShipmentPayload) {
  try {
    const warehouseId = await getWarehouseId();
    if (!warehouseId) {
      console.error("[fship] No warehouse ID configured. Set FSHIP_WAREHOUSE_ID env or fship_warehouse_id setting.");
      return null;
    }

    const itemCount = payload.items.reduce((s, x) => s + x.quantity, 0);
    const perItemPrice = itemCount > 0 ? Math.round(payload.total / itemCount) : payload.total;
    const volWeight = parseFloat(((15 * 15 * 15) / 5000).toFixed(2));

    const { ok, status, data } = await fshipRequest("POST", "/api/createforwardorder", {
      customer_Name: payload.customerName,
      customer_Mobile: payload.customerPhone,
      customer_Emailid: payload.customerEmail || "",
      customer_Address: payload.shippingAddress,
      customer_Address_Type: "Home",
      customer_PinCode: payload.pincode,
      customer_City: payload.city,
      orderId: `MILKCROP-${payload.orderId}`,
      invoice_Number: `INV-${payload.orderId}`,
      payment_Mode: payload.cod > 0 ? 1 : 2,
      order_Amount: payload.total,
      tax_Amount: 0,
      extra_Charges: 0,
      total_Amount: payload.total,
      cod_Amount: payload.cod > 0 ? payload.cod : 0,
      shipment_Weight: Math.max(0.5, payload.weight),
      shipment_Length: 15,
      shipment_Width: 15,
      shipment_Height: 15,
      volumetric_Weight: volWeight,
      pick_Address_ID: warehouseId,
      products: payload.items.map((i) => ({
        productName: i.productName,
        unitPrice: i.unitPrice || perItemPrice,
        quantity: i.quantity,
        productCategory: "Food & Grocery",
        hsnCode: "15020090",
        sku: `GHEE-${i.productName.replace(/\s+/g, "-").toUpperCase()}`,
        taxRate: 0,
        productDiscount: 0,
      })),
    });

    if (!ok) {
      console.error(`[fship] Shipment creation failed (${status}):`, JSON.stringify(data));
      return null;
    }

    const result = data as { waybill?: string; apiorderid?: number; status?: boolean; response?: string };
    console.info("[fship] Shipment created:", JSON.stringify(result));

    if (!result.status) {
      console.error("[fship] Fship returned error:", result.response);
      return null;
    }

    return { awb_code: result.waybill, shipment_id: String(result.apiorderid ?? "") };
  } catch (err) {
    console.error("[fship] createShipment error:", err);
    return null;
  }
}

export async function trackShipment(awbCode: string) {
  try {
    const { ok, data } = await fshipRequest("POST", "/api/trackinghistory", {
      waybill: awbCode,
    });
    if (!ok) return null;
    return data;
  } catch (err) {
    console.error("[fship] Tracking failed:", err);
    return null;
  }
}

export async function getShipmentStatus(awbCode: string) {
  try {
    const { ok, data } = await fshipRequest("POST", "/api/shipmentsummary", {
      waybill: awbCode,
    });
    if (!ok) return null;
    return data;
  } catch (err) {
    console.error("[fship] Status check failed:", err);
    return null;
  }
}
