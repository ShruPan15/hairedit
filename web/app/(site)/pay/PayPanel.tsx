"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { confirmAction, testPayAction } from "./actions";

type Props = {
  provider: "razorpay" | "mock"; keyId: string | null; orderId: string; amountPaise: number; amountLabel: string;
  description: string; prefill: { name?: string; contact?: string; email?: string }; holdExpiresAt: string | null;
};

declare global {
  interface Window { Razorpay?: new (o: Record<string, unknown>) => { open(): void; on(e: string, f: (r: unknown) => void): void } }
}

export function PayPanel(p: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!p.holdExpiresAt) return;
    const end = new Date(p.holdExpiresAt).getTime();
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [p.holdExpiresAt]);

  const finish = (r: { ok: boolean; next?: string; error?: string }) => {
    if (r.next) router.push(r.next);
    else setError(r.error ?? "Payment failed. Please try again.");
  };

  const openRazorpay = () => {
    setError(null);
    if (!window.Razorpay) return setError("Payment window is still loading. Please try again in a moment.");
    const rz = new window.Razorpay({
      key: p.keyId, amount: p.amountPaise, currency: "INR", order_id: p.orderId, name: "Hair Edit", description: p.description,
      prefill: p.prefill, theme: { color: "#14281F" },
      handler: (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
        start(async () => finish(await confirmAction(resp.razorpay_order_id, resp.razorpay_payment_id, resp.razorpay_signature))),
    });
    rz.on("payment.failed", () => setError("The payment didn't go through. You can try again."));
    rz.open();
  };

  const expired = left === 0;
  return (
    <div className="stack">
      {p.provider === "razorpay" && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />}
      {left !== null && (
        <p className={expired ? "alert alert-error" : "alert alert-info"} role="status" aria-live="polite">
          {expired ? "Your 10-minute hold has ended. You can still pay — if the time is still free it will be confirmed, otherwise you'll be refunded automatically." : `Your time is held for ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}.`}
        </p>
      )}
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {p.provider === "razorpay" ? (
        <button className="btn btn-gold" onClick={openRazorpay} disabled={pending}>{pending ? "Confirming…" : `Pay ${p.amountLabel}`}</button>
      ) : (
        <div className="draft-note stack-sm">
          <strong>Test payment mode</strong>
          <span>Razorpay keys aren&rsquo;t set yet, so no real money is taken. This button behaves like a successful payment.</span>
          <button className="btn btn-dark" onClick={() => start(async () => finish(await testPayAction(p.orderId)))} disabled={pending}>
            {pending ? "Confirming…" : `Pay ${p.amountLabel} (test)`}
          </button>
        </div>
      )}
      <p className="hint">Payments are processed securely by Razorpay (UPI, cards, netbanking). We never see your card details.</p>
    </div>
  );
}
