"use client";
import { useActionState } from "react";
import Link from "next/link";
import { bookAction, type BookState } from "./actions";

type Props = {
  salonId: string; serviceId: string; artistId: string; startsAt: string; backTo: string;
  defaultName: string; defaultPhone: string; cancelHours: number; depositDue: number;
};

export function DetailsForm(p: Props) {
  const [state, action, pending] = useActionState<BookState, FormData>(bookAction, {});
  return (
    <form action={action} className="form-grid">
      {state.error && (
        <div className="alert alert-error" role="alert">
          {state.error} <Link href={p.backTo.replace(/&time=[^&]*/, "")}>Choose another time</Link>
        </div>
      )}
      <input type="hidden" name="salonId" value={p.salonId} />
      <input type="hidden" name="serviceId" value={p.serviceId} />
      <input type="hidden" name="artistId" value={p.artistId} />
      <input type="hidden" name="startsAt" value={p.startsAt} />
      <div className="form-grid two">
        <div className="field"><label htmlFor="b-name">Name</label><input id="b-name" name="name" className="input" defaultValue={p.defaultName} autoComplete="name" required /></div>
        <div className="field"><label htmlFor="b-phone">Mobile</label><input id="b-phone" name="phone" className="input" type="tel" inputMode="tel" defaultValue={p.defaultPhone.replace(/^\+91/, "")} autoComplete="tel-national" /></div>
      </div>
      <div className="field"><label htmlFor="b-notes">Anything we should know? <span className="hint">(optional)</span></label><textarea id="b-notes" name="notes" className="textarea" maxLength={500} style={{ minHeight: "5rem" }} /></div>
      <div className="card stack-sm">
        <p className="label">Cancellation policy</p>
        <p className="muted">
          Cancel or reschedule free of charge up to <strong>{p.cancelHours} hours</strong> before your start time
          {p.depositDue > 0 ? " and your deposit is refunded in full. After that, the deposit is kept." : ". After that, please contact us."}
        </p>
        <label className="check"><input type="checkbox" name="policy" required /> <span>I have read and accept the <Link href="/policies/cancellation" target="_blank">cancellation policy</Link>.</span></label>
      </div>
      <button className="btn btn-gold" disabled={pending}>{pending ? "Reserving…" : p.depositDue > 0 ? "Continue to deposit" : "Confirm booking"}</button>
      {p.depositDue > 0 && <p className="hint">Your time is held for 10 minutes while you pay. The booking is confirmed once payment succeeds.</p>}
    </form>
  );
}
