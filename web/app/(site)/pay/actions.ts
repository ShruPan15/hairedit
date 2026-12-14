"use server";
import { confirmPayment } from "@/lib/booking";
import { mockSign, provider } from "@/lib/payments";
import { randomBytes } from "node:crypto";

export type PayResult = { ok: boolean; next?: string; error?: string };

function nextUrl(kind: string, refId: string, ok: boolean) {
  if (kind === "booking") return ok ? `/book/done/${refId}` : `/book?error=${encodeURIComponent("Sorry — that time was taken while you were paying. Your payment has been refunded. Please choose another time.")}`;
  return ok ? `/shop/order/${refId}` : `/bag?error=${encodeURIComponent("Sorry — an item sold out while you were paying. Your payment has been refunded.")}`;
}

/** Called by Razorpay checkout's success handler. The signature is verified on the server. */
export async function confirmAction(orderId: string, paymentId: string, signature: string): Promise<PayResult> {
  try {
    const r = await confirmPayment(orderId, paymentId, signature);
    return { ok: r.ok, next: nextUrl(r.kind, r.refId, r.ok) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** Test mode only: behaves like a successful Razorpay checkout. Refused when the real provider is active. */
export async function testPayAction(orderId: string): Promise<PayResult> {
  if (provider().name !== "mock") return { ok: false, error: "Test payments are off." };
  const paymentId = "test_pay_" + randomBytes(6).toString("hex");
  return confirmAction(orderId, paymentId, mockSign(orderId, paymentId));
}
