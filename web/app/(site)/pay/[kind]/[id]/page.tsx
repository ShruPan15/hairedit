import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { BookingError, startDepositPayment } from "@/lib/booking";
import { inr } from "@/lib/money";
import { formatDateLong, formatTime } from "@/lib/time";
import { PageHead } from "@/components/Todo";
import { PayPanel } from "../../PayPanel";
import { provider } from "@/lib/payments";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

export default async function PayPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await currentUser();

  if (kind === "booking") {
    if (!user) redirect(`/sign-in?next=/pay/booking/${id}`);
    const b = await one<{ status: string; code: string; service: string; salon: string; artist: string; starts_at: Date; price_paise: number; deposit_paise: number; hold_expires_at: Date | null }>(
      `select b.status, b.code, sv.name service, sl.name salon, a.name artist, b.starts_at, b.price_paise, b.deposit_paise, b.hold_expires_at
         from bookings b join services sv on sv.id = b.service_id join salons sl on sl.id = b.salon_id join artists a on a.id = b.artist_id
        where b.id = $1 and b.client_id = $2`,
      [id, user.id],
    );
    if (!b) notFound();
    if (b.status === "confirmed") redirect(`/book/done/${id}`);
    if (b.status !== "held") redirect(`/book?error=${encodeURIComponent("That hold ended before payment. Please choose a time again.")}`);
    let pay;
    try {
      pay = await startDepositPayment(id, user.id);
    } catch (e) {
      if (e instanceof BookingError) redirect(`/book?error=${encodeURIComponent(e.message)}`);
      throw e;
    }
    return (
      <div className="wrap page" style={{ maxWidth: 640 }}>
        <PageHead eyebrow={`Booking ${b.code}`} title="Pay your deposit" />
        <div className="card stack-sm" style={{ marginBottom: "var(--s3)" }}>
          <p><strong>{b.service}</strong> with {b.artist}</p>
          <p className="muted">{b.salon} · {formatDateLong(b.starts_at)}, {formatTime(b.starts_at)}</p>
          <div className="totals">
            <span>Service price</span><span>{inr(b.price_paise)}</span>
            <span>Deposit now ({Math.round((b.deposit_paise / b.price_paise) * 100)}%)</span><span>{inr(b.deposit_paise)}</span>
            <span>Pay at the salon</span><span>{inr(b.price_paise - b.deposit_paise)}</span>
          </div>
        </div>
        <PayPanel
          provider={pay.provider} keyId={pay.keyId} orderId={pay.orderId} amountPaise={pay.amountPaise} amountLabel={inr(pay.amountPaise)}
          description={`Deposit ${b.code}`} prefill={{ name: user.name ?? undefined, contact: user.phone ?? undefined, email: user.email ?? undefined }}
          holdExpiresAt={b.hold_expires_at?.toISOString() ?? null}
        />
      </div>
    );
  }

  if (kind === "order") {
    const o = await one<{ code: string; status: string; total_paise: number; name: string; phone: string; email: string | null; user_id: string | null }>(
      "select code, status, total_paise, name, phone, email, user_id from orders where id = $1",
      [id],
    );
    if (!o) notFound();
    if (o.user_id && o.user_id !== user?.id) notFound();
    if (o.status !== "pending_payment") redirect(`/shop/order/${id}`);
    const pay = await one<{ provider_order_id: string; provider: string }>("select provider_order_id, provider from payments where kind = 'order' and ref_id = $1 and status = 'created' order by created_at desc limit 1", [id]);
    if (!pay) notFound();
    return (
      <div className="wrap page" style={{ maxWidth: 640 }}>
        <PageHead eyebrow={`Order ${o.code}`} title="Payment" />
        <PayPanel
          provider={pay.provider as "razorpay" | "mock"} keyId={provider().publicKey()} orderId={pay.provider_order_id} amountPaise={o.total_paise}
          amountLabel={inr(o.total_paise)} description={`Order ${o.code}`} prefill={{ name: o.name, contact: o.phone, email: o.email ?? undefined }}
          holdExpiresAt={null}
        />
      </div>
    );
  }
  notFound();
}
