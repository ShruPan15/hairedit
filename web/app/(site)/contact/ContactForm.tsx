"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { sendContact, type ContactState } from "./actions";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {});
  const [t] = useState(() => Date.now());
  if (state.ok) return <p className="alert alert-ok" role="status">Thank you — we&rsquo;ll reply soon.</p>;
  return (
    <form action={action} className="form-grid" noValidate>
      {state.error && <p className="alert alert-error" role="alert">{state.error}</p>}
      <input type="hidden" name="t" value={t} />
      <div className="hp" aria-hidden="true"><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="field"><label htmlFor="c-name">Name</label><input id="c-name" name="name" className="input" autoComplete="name" required /></div>
      <div className="form-grid two">
        <div className="field"><label htmlFor="c-phone">Mobile</label><input id="c-phone" name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel" /></div>
        <div className="field"><label htmlFor="c-email">Email</label><input id="c-email" name="email" className="input" type="email" autoComplete="email" /></div>
      </div>
      <p className="hint">A mobile number or email, so we can reply.</p>
      <div className="field"><label htmlFor="c-msg">Message</label><textarea id="c-msg" name="message" className="textarea" required maxLength={3000} /></div>
      <label className="check"><input type="checkbox" name="consent" required /> <span>I agree to Hair Edit using these details to reply to me. See our <Link href="/policies/privacy">privacy policy</Link>.</span></label>
      <button className="btn btn-dark" disabled={pending}>{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}
