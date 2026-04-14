const MSG91_URL = "https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";
const INTEGRATED_NUMBER = "918096669552";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export async function sendOrderStatusWhatsApp(opts: {
  phone: string;
  customerName: string;
  orderId: number;
  status: string;
}): Promise<void> {
  const apiKey = process.env.WHATSAPP_API_KEY;
  const statusLabel = STATUS_LABELS[opts.status];

  if (!statusLabel) {
    console.log(`[WhatsApp] Skipping notification for internal status: ${opts.status}`);
    return;
  }

  if (!apiKey) {
    console.log(`[WhatsApp TEST] Would notify ${opts.phone} — Order #${opts.orderId} status: ${statusLabel}`);
    return;
  }

  const to = normalizePhone(opts.phone);
  const body = {
    integrated_number: INTEGRATED_NUMBER,
    content_type: "template",
    payload: {
      messaging_product: "whatsapp",
      type: "template",
      template: {
        name: "order_status_update",
        language: { code: "en", policy: "deterministic" },
        namespace: null,
        to_and_components: [
          {
            to: [to],
            components: {
              body_status: {
                type: "text",
                value: statusLabel,
                parameter_name: "status",
              },
              body_name: {
                type: "text",
                value: opts.customerName,
                parameter_name: "name",
              },
              body_order_id: {
                type: "text",
                value: String(opts.orderId),
                parameter_name: "order_id",
              },
            },
          },
        ],
      },
    },
  };

  try {
    const res = await fetch(MSG91_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", authkey: apiKey },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    console.log(`[WhatsApp] Order #${opts.orderId} → ${to} (${statusLabel}): ${res.status} ${text}`);
  } catch (err) {
    console.error(`[WhatsApp] Failed to send for order #${opts.orderId}:`, err);
  }
}
