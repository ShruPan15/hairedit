"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { checkoutAction, type CheckoutState } from "../shop/actions";

export function CheckoutForm({ salons, initial, defaults }: { salons: { id: string; name: string; address: string | null }[]; initial: "ship" | "pickup"; defaults: { name: string; phone: string; email: string } }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(checkoutAction, {});
  const [mode, setModeState] = useState(initial);
  const router = useRouter();
  const setMode = (m: "ship" | "pickup") => {
    setModeState(m);
    router.replace(`/checkout?fulfilment=${m}`, { scroll: false });
  };
  return (
    <form action={action} className="form-grid">
      {state.error && <p className="alert alert-error" role="alert">{state.error}</p>}
      <fieldset className="stack-sm" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label">Delivery</legend>
        <label className="check"><input type="radio" name="fulfilment" value="ship" checked={mode === "ship"} onChange={() => setMode("ship")} /> <span>Ship in India</span></label>
        <label className="check"><input type="radio" name="fulfilment" value="pickup" checked={mode === "pickup"} onChange={() => setMode("pickup")} disabled={!salons.length} /> <span>Pick up in salon (free)</span></label>
      </fieldset>
      <div className="form-grid two">
        <div className="field"><label htmlFor="o-name">Name</label><input id="o-name" name="name" className="input" autoComplete="name" defaultValue={defaults.name} required /></div>
        <div className="field"><label htmlFor="o-phone">Mobile</label><input id="o-phone" name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel-national" defaultValue={defaults.phone} required /></div>
      </div>
      <div className="field"><label htmlFor="o-email">Email <span className="hint">(optional, for your receipt)</span></label><input id="o-email" name="email" type="email" className="input" autoComplete="email" defaultValue={defaults.email} /></div>
      {mode === "ship" ? (
        <div className="form-grid">
          <div className="field"><label htmlFor="o-l1">Address</label><input id="o-l1" name="line1" className="input" autoComplete="address-line1" required /></div>
          <div className="field"><label htmlFor="o-l2">Apartment, landmark <span className="hint">(optional)</span></label><input id="o-l2" name="line2" className="input" autoComplete="address-line2" /></div>
          <div className="form-grid two">
            <div className="field"><label htmlFor="o-city">City</label><input id="o-city" name="city" className="input" autoComplete="address-level2" required /></div>
            <div className="field"><label htmlFor="o-state">State</label><input id="o-state" name="state" className="input" autoComplete="address-level1" required /></div>
          </div>
          <div className="field" style={{ maxWidth: 200 }}><label htmlFor="o-pin">PIN code</label><input id="o-pin" name="pincode" className="input" inputMode="numeric" autoComplete="postal-code" maxLength={6} required /></div>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="o-salon">Pickup salon</label>
          <select id="o-salon" name="salonId" className="select" required defaultValue="">
            <option value="" disabled>Choose a salon</option>
            {salons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.address ? ` — ${s.address}` : ""}</option>)}
          </select>
        </div>
      )}
      <p className="hint">Prices, discounts and stock are checked again when you place the order. Stock is held for 30 minutes while you pay.</p>
      <button className="btn btn-gold" disabled={pending}>{pending ? "Placing order…" : "Continue to payment"}</button>
    </form>
  );
}
