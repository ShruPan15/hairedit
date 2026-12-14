"use server";
import { redirect } from "next/navigation";
import { createSession, endSession, normaliseTarget, startOtp, verifyOtp } from "@/lib/auth";

export type OtpState = { step: "ask" | "code"; target?: string; kind?: "phone" | "email"; devCode?: string; error?: string; done?: boolean };

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/account");

export async function otpAction(prev: OtpState, form: FormData): Promise<OtpState> {
  const intent = String(form.get("intent") ?? "send");
  if (intent === "send" || prev.step === "ask") {
    const t = normaliseTarget(String(form.get("target") ?? ""));
    if (!t) return { step: "ask", error: "Enter a 10-digit Indian mobile number or an email address." };
    try {
      const { devCode } = await startOtp(t.value);
      return { step: "code", target: t.value, kind: t.kind, devCode };
    } catch (e) {
      return { step: "ask", error: (e as Error).message };
    }
  }
  const code = String(form.get("code") ?? "").replace(/\D/g, "");
  const user = await verifyOtp(prev.target!, prev.kind!, code, String(form.get("name") ?? ""));
  if (!user) return { ...prev, error: "That code didn't work. Check it, or send a new one." };
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function signOutAction() {
  await endSession();
  redirect("/");
}
