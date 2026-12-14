"use client";
import { useActionState } from "react";
import { otpAction, type OtpState } from "@/app/auth-actions";

/** Mobile or email → 6-digit code. Creates a free member account on first sign-in. */
export function SignInForm({ next, askName = false }: { next: string; askName?: boolean }) {
  const [state, action, pending] = useActionState<OtpState, FormData>(otpAction, { step: "ask" });
  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="next" value={next} />
      {state.error && <p className="alert alert-error" role="alert">{state.error}</p>}
      {state.step === "ask" ? (
        <>
          <div className="field">
            <label htmlFor="si-target">Mobile number or email</label>
            <input id="si-target" name="target" className="input" autoComplete="username" inputMode="email" placeholder="98765 43210 or you@example.com" required />
            <span className="hint">We&rsquo;ll send you a 6-digit code. No password needed.</span>
          </div>
          <button className="btn btn-dark" name="intent" value="send" disabled={pending}>{pending ? "Sending…" : "Send code"}</button>
        </>
      ) : (
        <>
          <p role="status">We sent a code to <strong>{state.target}</strong>.</p>
          {state.devCode && <p className="draft-note">Development mode: your code is <strong>{state.devCode}</strong>. (Real codes go by SMS or email once a provider is set up.)</p>}
          {askName && (
            <div className="field"><label htmlFor="si-name">Your name</label><input id="si-name" name="name" className="input" autoComplete="name" /></div>
          )}
          <div className="field">
            <label htmlFor="si-code">6-digit code</label>
            <input id="si-code" name="code" className="input" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus />
          </div>
          <div className="btn-row">
            <button className="btn btn-dark" name="intent" value="verify" disabled={pending}>{pending ? "Checking…" : "Sign in"}</button>
            <button className="btn btn-outline" name="intent" value="send" formNoValidate disabled={pending}>Send a new code</button>
          </div>
          <input type="hidden" name="target" value={state.target} />
        </>
      )}
    </form>
  );
}
