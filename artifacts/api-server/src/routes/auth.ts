import { Router } from "express";
import { db, cartSessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const otpStore = new Map<string, { otp: string; expiresAt: number; verified: boolean }>();

function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) return digits.slice(2);
  return digits;
}

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendWhatsAppOtp(phone: string, otp: string): Promise<boolean> {
  const apiKey = process.env.WHATSAPP_API_KEY;
  const senderId = process.env.WHATSAPP_SENDER_ID;

  if (!apiKey || !senderId) {
    console.log(`[OTP TEST MODE] Phone: ${phone} — OTP: ${otp}`);
    return true;
  }

  const requestBody = {
    integrated_number: senderId,
    content_type: "template",
    payload: {
      messaging_product: "whatsapp",
      type: "template",
      template: {
        name: "customer_otp",
        language: {
          code: "en",
          policy: "deterministic",
        },
        namespace: "5975f68a_09fb_4b4d_9f7d_d665c98faf1b",
        to_and_components: [
          {
            to: [`91${phone}`],
            components: {
              body_1: {
                type: "text",
                value: otp,
              },
              button_1: {
                subtype: "url",
                type: "text",
                value: otp,
              },
            },
          },
        ],
      },
    },
  };

  console.log(`[OTP] Sending to 91${phone}:`, JSON.stringify(requestBody));

  try {
    const res = await fetch(
      `https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authkey: apiKey,
        },
        body: JSON.stringify(requestBody),
      }
    );

    const responseText = await res.text();
    console.log(`[OTP] MSG91 status: ${res.status}, body: ${responseText}`);

    return res.ok;
  } catch (err) {
    console.error("WhatsApp OTP send error:", err);
    return false;
  }
}

router.post("/auth/send-otp", async (req, res) => {
  const { phone: rawPhone, cartItems, cartTotal, customerName } = req.body as {
    phone?: string;
    cartItems?: unknown;
    cartTotal?: number;
    customerName?: string;
  };
  const phone = rawPhone ? normalizeIndianPhone(rawPhone) : "";

  if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
    return res.status(400).json({ error: "Enter a valid 10-digit mobile number" });
  }

  const otp = generateOtp();
  const expiresAt = Date.now() + 10 * 60 * 1000;
  otpStore.set(phone, { otp, expiresAt, verified: false });

  // Save cart session for abandoned cart tracking (best-effort)
  try {
    const [existing] = await db.select({ id: cartSessionsTable.id })
      .from(cartSessionsTable)
      .where(eq(cartSessionsTable.phone, phone));
    if (existing) {
      await db.update(cartSessionsTable)
        .set({
          cartItems: cartItems ?? undefined,
          cartTotal: cartTotal != null ? cartTotal.toString() : undefined,
          customerName: customerName ?? undefined,
          status: "active",
          updatedAt: new Date(),
        })
        .where(eq(cartSessionsTable.id, existing.id));
    } else {
      await db.insert(cartSessionsTable).values({
        phone,
        customerName: customerName ?? null,
        cartItems: cartItems ?? null,
        cartTotal: cartTotal != null ? cartTotal.toString() : null,
        status: "active",
      });
    }
  } catch (e) {
    console.warn("[send-otp] cart session save failed:", e);
  }

  const sent = await sendWhatsAppOtp(phone, otp);
  if (!sent) {
    return res.status(500).json({ error: "Failed to send OTP. Please try again." });
  }

  const isTestMode = !process.env.WHATSAPP_API_KEY || !process.env.WHATSAPP_SENDER_ID;
  res.json({
    success: true,
    message: isTestMode ? "OTP sent (test mode)" : "OTP sent via WhatsApp",
    ...(isTestMode && { testOtp: otp }),
  });
});

router.post("/auth/verify-otp", (req, res) => {
  const { phone: rawPhone, otp } = req.body as { phone?: string; otp?: string };
  const phone = rawPhone ? normalizeIndianPhone(rawPhone) : "";

  if (!phone || !otp) {
    return res.status(400).json({ error: "Phone and OTP required" });
  }

  const record = otpStore.get(phone);
  if (!record) {
    return res.status(400).json({ error: "OTP expired or not sent. Please request again." });
  }
  if (Date.now() > record.expiresAt) {
    otpStore.delete(phone);
    return res.status(400).json({ error: "OTP expired. Please request a new one." });
  }
  if (record.otp !== otp) {
    return res.status(400).json({ error: "Incorrect OTP. Please try again." });
  }

  record.verified = true;
  otpStore.set(phone, record);

  res.json({ success: true, message: "Phone verified successfully" });
});

export default router;
