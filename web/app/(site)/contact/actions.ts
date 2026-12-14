"use server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { one, q } from "@/lib/db";

export type ContactState = { ok?: boolean; error?: string };

/** Spam protection: hidden honeypot field, minimum fill time, and 5 messages per hour per IP. */
export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  if (String(form.get("website") ?? "")) return { ok: true }; // bot filled the honeypot: pretend success
  const started = Number(form.get("t") ?? 0);
  if (!started || Date.now() - started < 3000) return { error: "That was very quick — please try again." };
  const name = String(form.get("name") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (!name || !message) return { error: "Please add your name and a message." };
  if (!phone && !email) return { error: "Please add a mobile number or email so we can reply." };
  if (!form.get("consent")) return { error: "Please agree to us using your details to reply." };
  if (message.length > 3000) return { error: "Please keep your message under 3000 characters." };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = createHash("sha256").update(ip + (process.env.APP_SECRET ?? "")).digest("hex");
  const n = await one<{ n: number }>("select count(*)::int n from rate_limits where bucket = $1 and hit_at > now() - interval '1 hour'", ["contact:" + ipHash]);
  if ((n?.n ?? 0) >= 5) return { error: "Too many messages. Please try again later or use WhatsApp." };
  await q("insert into rate_limits (bucket) values ($1)", ["contact:" + ipHash]);
  await q("insert into contact_messages (name, phone, email, message, ip_hash) values ($1,$2,$3,$4,$5)", [name, phone || null, email || null, message, ipHash]);
  return { ok: true };
}
