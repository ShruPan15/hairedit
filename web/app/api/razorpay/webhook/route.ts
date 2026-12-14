import { verifyWebhook } from "@/lib/payments";
import { confirmVerifiedPayment } from "@/lib/booking";

// Backup path: if the browser closes after paying, Razorpay's signed webhook still confirms the
// booking/order. Configure in Razorpay Dashboard → Webhooks with event "payment.captured".
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature"))) return new Response("bad signature", { status: 400 });
  const evt = JSON.parse(raw);
  if (evt.event === "payment.captured") {
    const p = evt.payload?.payment?.entity;
    if (p?.order_id && p?.id) await confirmVerifiedPayment(p.order_id, p.id).catch((e) => console.error("webhook confirm", e));
  }
  return Response.json({ ok: true });
}
