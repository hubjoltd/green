import { Router } from "express";
import crypto from "crypto";
import { getSetting } from "./settings";

const router = Router();

function sha512(str: string) {
  return crypto.createHash("sha512").update(str).digest("hex");
}

async function getEasebuzzConfig() {
  const key = (process.env.EASEBUZZ_MERCHANT_KEY || await getSetting("easebuzz_merchant_key") || "").trim();
  const salt = (process.env.EASEBUZZ_SALT || await getSetting("easebuzz_salt") || "").trim();
  const mode = (process.env.EASEBUZZ_MODE || await getSetting("easebuzz_mode") || "test").trim();
  // Server-side API endpoint (returns access_key, then redirect to pay page)
  const apiUrl = mode === "live"
    ? "https://pay.easebuzz.in/payment/initiateLink"
    : "https://testpay.easebuzz.in/payment/initiateLink";
  // Hosted payment page URL (user lands here after redirect)
  const payUrl = mode === "live"
    ? "https://pay.easebuzz.in/pay"
    : "https://testpay.easebuzz.in/pay";
  return { key, salt, mode, apiUrl, payUrl };
}

router.post("/payment/initiate", async (req, res) => {
  try {
    const { key: MERCHANT_KEY, salt: MERCHANT_SALT, apiUrl: EASEBUZZ_API_URL, payUrl: EASEBUZZ_PAY_URL, mode } = await getEasebuzzConfig();

    if (!MERCHANT_KEY || !MERCHANT_SALT) {
      return res.status(503).json({
        error: "Payment gateway not configured. Please add your Easebuzz credentials in Admin Settings.",
      });
    }

    const {
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      phone,
      address,
      city,
      state,
      zipcode,
      udf1 = "",
      udf2 = "",
      udf3 = "",
      udf4 = "",
      udf5 = "",
    } = req.body;

    if (!txnid || !amount || !firstname || !email || !phone) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const amountStr = parseFloat(amount).toFixed(2);

    // udf5 must NOT contain URLs — Easebuzz rejects special characters like ://
    // The callbacks (surl/furl) already POST to our own server, so req.headers.host
    // in the callback gives us the correct redirect domain without needing udf5.
    const udf5Final = udf5 || ""; // pass through whatever frontend sent, default empty

    // Easebuzz hash formula: key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt
    const hashStr = `${MERCHANT_KEY}|${txnid}|${amountStr}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5Final}||||||${MERCHANT_SALT}`;
    const hash = sha512(hashStr);

    console.log(`[payment] mode=${mode} key=${MERCHANT_KEY.slice(0, 2)}...${MERCHANT_KEY.slice(-2)} amount=${amountStr} txnid=${txnid} host=${req.headers.host}`);

    // surl/furl use the API server (same origin as the request host)
    const apiBase = `https://${req.headers.host}`;
    const surl = `${apiBase}/api/payment/easebuzz-success`;
    const furl = `${apiBase}/api/payment/easebuzz-failure`;

    // Build URL-encoded form body for server-side API call
    const formBody = new URLSearchParams({
      key: MERCHANT_KEY,
      txnid,
      amount: amountStr,
      productinfo: productinfo ?? "",
      firstname,
      email,
      phone: (phone ?? "").replace(/^\+91/, "").replace(/^91/, "").replace(/\D/g, "").slice(-10),
      address: address ?? "",
      city: city ?? "",
      state: state ?? "",
      zipcode: zipcode ?? "",
      country: "India",
      udf1, udf2, udf3, udf4, udf5: udf5Final,
      hash,
      surl,
      furl,
    });

    // Call Easebuzz server-side API to get access_key
    const ebRes = await fetch(EASEBUZZ_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formBody.toString(),
    });

    const ebData = await ebRes.json() as { status: number; data?: string; error_desc?: string; [k: string]: unknown };
    console.log(`[payment] Easebuzz API response:`, JSON.stringify(ebData));

    if (ebData.status !== 1 || !ebData.data) {
      const errMsg = ebData.error_desc || JSON.stringify(ebData);
      console.error(`[payment] Easebuzz initiate failed: ${errMsg}`);
      return res.status(502).json({ error: `Payment gateway error: ${errMsg}` });
    }

    const accessKey = ebData.data;
    return res.json({ redirect_url: `${EASEBUZZ_PAY_URL}/${accessKey}` });
  } catch (err) {
    console.error("Payment initiate error:", err);
    return res.status(500).json({ error: "Failed to initiate payment" });
  }
});

// Easebuzz browser redirect handlers — receive POST from Easebuzz, redirect browser to frontend.
// The POST arrives at our own server, so req.headers.host is always our production domain.
// We do NOT use udf5 for redirects — Easebuzz rejects URLs (containing ://) in udf fields.
router.post("/payment/easebuzz-success", async (req, res) => {
  try {
    const { salt: MERCHANT_SALT } = await getEasebuzzConfig();
    const {
      status, hash, key, txnid, amount, productinfo, firstname, email,
      udf1 = "", udf2 = "", udf3 = "", udf4 = "", udf5 = "",
    } = req.body;

    // The callback POST arrives at our own server, so req.headers.host is our production domain.
    // Do NOT rely on udf5 for the redirect — Easebuzz rejects URLs in udf fields.
    const origin = `https://${req.headers.host}`;

    // Verify hash
    let verified = false;
    if (MERCHANT_SALT && hash) {
      const reverseStr = `${MERCHANT_SALT}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
      const expectedHash = sha512(reverseStr);
      verified = hash === expectedHash;
      if (!verified) console.warn(`[payment] Hash mismatch for txnid=${txnid}`);
    }

    if (status === "success" && verified) {
      // Confirm order in DB — pass full Easebuzz data for recovery if order wasn't pre-created
      if (txnid) {
        try {
          const confirmRes = await fetch(`https://${req.headers.host}/api/orders/payment-confirm`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              txnid, status: "success",
              // Recovery data — used only if order not found by txnid
              recovery: { firstname, email, phone: req.body.phone ?? "", amount, productinfo, address: req.body.address ?? "", city: req.body.city ?? "", zipcode: req.body.zipcode ?? "", state: req.body.state ?? "" },
            }),
          });
          if (!confirmRes.ok) {
            console.error(`[payment] CRITICAL: payment-confirm failed for txnid=${txnid} status=${confirmRes.status}`);
          }
        } catch (e) {
          console.error("[payment] payment-confirm error:", e);
        }
      }
      return res.redirect(303, `${origin}/payment/success?txnid=${encodeURIComponent(txnid || "")}&amount=${encodeURIComponent(amount || "")}`);
    } else {
      if (txnid) {
        fetch(`https://${req.headers.host}/api/orders/payment-confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ txnid, status: "failed" }),
        }).catch((e) => console.error("[payment] payment-confirm error:", e));
      }
      return res.redirect(303, `${origin}/payment/failure?txnid=${encodeURIComponent(txnid || "")}&reason=${encodeURIComponent(status || "failed")}`);
    }
  } catch (err) {
    console.error("Easebuzz success callback error:", err);
    const fallback = `https://${req.headers.host}`;
    return res.redirect(303, `${fallback}/payment/failure`);
  }
});

router.post("/payment/easebuzz-failure", async (req, res) => {
  try {
    const { txnid = "", status = "failed" } = req.body;
    const origin = `https://${req.headers.host}`;
    if (txnid) {
      fetch(`https://${req.headers.host}/api/orders/payment-confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txnid, status: "failed" }),
      }).catch((e) => console.error("[payment] payment-confirm error:", e));
    }
    return res.redirect(303, `${origin}/payment/failure?txnid=${encodeURIComponent(txnid)}&reason=${encodeURIComponent(status)}`);
  } catch (err) {
    console.error("Easebuzz failure callback error:", err);
    const fallback = `https://${req.headers.host}`;
    return res.redirect(303, `${fallback}/payment/failure`);
  }
});

router.post("/payment/callback", async (req, res) => {
  try {
    const { salt: MERCHANT_SALT } = await getEasebuzzConfig();
    if (!MERCHANT_SALT) return res.status(503).json({ error: "Not configured" });

    const {
      status, hash, key, txnid, amount, productinfo, firstname, email,
      udf1 = "", udf2 = "", udf3 = "", udf4 = "", udf5 = "",
    } = req.body;

    const reverseStr = `${MERCHANT_SALT}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
    const expectedHash = sha512(reverseStr);

    if (hash !== expectedHash) {
      console.warn("Easebuzz hash mismatch", { received: hash, expected: expectedHash });
      return res.status(400).json({ error: "Hash verification failed" });
    }

    return res.json({ success: true, status, txnid });
  } catch (err) {
    console.error("Payment callback error:", err);
    return res.status(500).json({ error: "Callback processing failed" });
  }
});

export default router;
