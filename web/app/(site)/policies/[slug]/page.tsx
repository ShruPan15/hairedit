import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, T } from "@/components/Todo";
import { getSettings, type Settings } from "@/lib/settings";
import { TODO } from "@/lib/site";
import { inr } from "@/lib/money";

const titles: Record<string, string> = { privacy: "Privacy policy", cancellation: "Cancellation & rescheduling", returns: "Returns & refunds" };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: titles[slug] ?? "Policy" };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!titles[slug]) notFound();
  const s = await getSettings();
  return (
    <div className="wrap page">
      <PageHead eyebrow="Policies" title={titles[slug]} />
      <div className="prose">
        <p className="draft-note">
          <strong>Draft for Hair Edit to review.</strong> This text was drafted for you and is not legal advice. Please check it — ideally with a
          professional — before the site goes live.
        </p>
        {slug === "privacy" && <Privacy s={s} />}
        {slug === "cancellation" && <Cancellation s={s} />}
        {slug === "returns" && <Returns s={s} />}
      </div>
    </div>
  );
}

const Email = ({ s }: { s: Settings }) => (s.contact_email ? <a href={`mailto:${s.contact_email}`}>{s.contact_email}</a> : <T v={TODO("Contact email")} />);

function Privacy({ s }: { s: Settings }) {
  return (
    <>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your mobile number or email, and your name.</li>
        <li><strong>Bookings:</strong> the salon, service, artist and time you choose, and notes you add.</li>
        <li><strong>Consultations:</strong> whether a consultation was completed and the strand-test result, recorded by our staff.</li>
        <li><strong>Orders:</strong> your delivery address or pickup salon, and what you bought.</li>
        <li><strong>Payments:</strong> handled by our payment provider (Razorpay). We do not see or store your card or UPI details.</li>
        <li><strong>Photos:</strong> we only show photos of your hair in our gallery if you have given consent. You can withdraw it at any time and the photo is removed from the site straight away.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>To take and manage your bookings and orders, to apply member discounts, to contact you about your appointment, and to keep records we are required to keep. We do not sell your data.</p>
      <h2>How long we keep it</h2>
      <p>For as long as you have an account, and afterwards only as long as the law requires for business records. <T v={TODO("Retention period")} /></p>
      <h2>Your choices</h2>
      <p>You can ask to see, correct or delete your data, or withdraw photo consent, by writing to <Email s={s} />.</p>
      <h2>Cookies</h2>
      <p>We use one essential cookie to keep you signed in. We do not use advertising cookies.</p>
    </>
  );
}

function Cancellation({ s }: { s: Settings }) {
  return (
    <>
      <h2>Deposits</h2>
      <p>
        Services priced {s.deposit_threshold_paise !== null ? <>over {inr(s.deposit_threshold_paise)}</> : <T v={TODO("deposit threshold")} />} need a deposit of{" "}
        {s.deposit_percent}% of the price, paid online when you book. Your booking is confirmed once the payment succeeds. The deposit counts towards the price of your service.
      </p>
      <h2>Free cancellation</h2>
      <p>You can cancel free of charge up to <strong>{s.cancel_window_hours} hours before</strong> your start time, from your account. Any deposit is refunded in full to the original payment method.</p>
      <h2>Late cancellation and no-shows</h2>
      <p>If you cancel less than {s.cancel_window_hours} hours before your start time, or don&rsquo;t arrive, the deposit is kept.</p>
      <h2>Rescheduling</h2>
      <p>You can move your booking up to {s.cancel_window_hours} hours before the start time, from your account. After that, please contact us.</p>
      <h2>Straightening</h2>
      <p>Ammonia-free straightening can only be booked after a completed consultation and a passed strand test. Both are free. See <Link href="/treatments">Treatments</Link>.</p>
      <h2>Refund timing</h2>
      <p>Refunds usually reach your account within 5–7 working days, depending on your bank. <T v={TODO("Confirm refund timing")} /></p>
    </>
  );
}

function Returns({ s }: { s: Settings }) {
  return (
    <>
      <h2>Returns</h2>
      <p>
        You can return unopened, unused products in their original packaging within{" "}
        {s.return_window_days !== null ? <strong>{s.return_window_days} days</strong> : <T v={TODO("return window")} />} of delivery or pickup. For hygiene reasons we cannot accept opened products unless they arrived damaged or faulty.
      </p>
      <h2>Damaged or wrong items</h2>
      <p>Tell us within 48 hours of delivery, with a photo, at <Email s={s} />, and we will replace or refund the item.</p>
      <h2>How refunds work</h2>
      <p>Once we receive and check the return, we refund the product price to your original payment method. Shipping fees are refunded only if the item was damaged or wrong.</p>
      <h2>Delivery</h2>
      <p>
        We ship within India{s.shipping_fee_paise !== null ? <> for {inr(s.shipping_fee_paise)}</> : <> — <T v={TODO("shipping fee")} /></>}
        {s.delivery_time_text ? <>, usually {s.delivery_time_text}</> : <> — <T v={TODO("delivery time")} /></>}. Pickup from a salon is free.
      </p>
    </>
  );
}
