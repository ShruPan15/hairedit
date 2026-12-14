import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Payment providers. Razorpay is the real one (INR, UPI, cards, netbanking).
 * "mock" is a clearly labelled test mode for development and demos before Razorpay keys exist;
 * it is refused in production unless ALLOW_TEST_PAYMENTS=1 is set deliberately.
 * Keys come only from environment variables (the host's secret settings), never from code.
 */
export interface PaymentProvider {
  name: "razorpay" | "mock";
  createOrder(amountPaise: number, receipt: string): Promise<{ orderId: string }>;
  verify(orderId: string, paymentId: string, signature: string): boolean;
  refund(paymentId: string, amountPaise: number): Promise<{ refundId: string }>;
  /** Public data the browser needs to open checkout. */
  publicKey(): string | null;
}

function hmac(secret: string, data: string) {
  return createHmac("sha256", secret).update(data).digest("hex");
}

function safeEq(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const razorpay = (): PaymentProvider => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) throw new Error("Razorpay keys are not set (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET).");
  const auth = "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64");
  const api = async (path: string, body: unknown) => {
    const res = await fetch(`https://api.razorpay.com/v1${path}`, {
      method: "POST",
      headers: { authorization: auth, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(`Razorpay error: ${json?.error?.description ?? res.status}`);
    return json;
  };
  return {
    name: "razorpay",
    async createOrder(amountPaise, receipt) {
      const o = await api("/orders", { amount: amountPaise, currency: "INR", receipt });
      return { orderId: o.id };
    },
    verify(orderId, paymentId, signature) {
      return safeEq(hmac(secret, `${orderId}|${paymentId}`), signature);
    },
    async refund(paymentId, amountPaise) {
      const r = await api(`/payments/${paymentId}/refund`, { amount: amountPaise });
      return { refundId: r.id };
    },
    publicKey: () => keyId,
  };
};

const mockSecret = () => process.env.APP_SECRET ?? "dev-only-secret";

const mock = (): PaymentProvider => {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_TEST_PAYMENTS !== "1") {
    throw new Error("Test payments are disabled in production. Add Razorpay keys.");
  }
  return {
    name: "mock",
    async createOrder() {
      return { orderId: "test_order_" + randomBytes(8).toString("hex") };
    },
    verify(orderId, paymentId, signature) {
      return safeEq(hmac(mockSecret(), `${orderId}|${paymentId}`), signature);
    },
    async refund() {
      return { refundId: "test_refund_" + randomBytes(6).toString("hex") };
    },
    publicKey: () => null,
  };
};

/** Used only by the test checkout page to simulate what Razorpay's checkout returns. */
export function mockSign(orderId: string, paymentId: string) {
  return hmac(mockSecret(), `${orderId}|${paymentId}`);
}

export function provider(): PaymentProvider {
  const p = process.env.PAYMENTS_PROVIDER ?? (process.env.RAZORPAY_KEY_ID ? "razorpay" : "mock");
  return p === "razorpay" ? razorpay() : mock();
}

/** Razorpay webhook signature check (X-Razorpay-Signature over the raw body). */
export function verifyWebhook(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  return safeEq(hmac(secret, rawBody), signature);
}
