import "server-only";
import { createHash, randomBytes, randomInt, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { one, q } from "./db";
import { sendOtp } from "./notify";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const COOKIE = "he_session";
const SESSION_DAYS = 30;
const OTP_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

export type User = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  role: "client" | "staff" | "owner";
  salon_id: string | null;
};

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Normalises an Indian mobile or an email. Returns null if it is neither. */
export function normaliseTarget(raw: string): { kind: "phone" | "email"; value: string } | null {
  const s = raw.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { kind: "email", value: s.toLowerCase() };
  const digits = s.replace(/[^\d+]/g, "");
  const m = digits.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  if (m) return { kind: "phone", value: `+91${m[1]}` };
  return null;
}

export function showDevOtp() {
  return process.env.NODE_ENV !== "production" || process.env.DEV_SHOW_OTP === "1";
}

/** Creates and sends a 6-digit code. Returns the code only in development. */
export async function startOtp(target: string): Promise<{ devCode?: string }> {
  const recent = await one<{ n: number }>(
    "select count(*)::int n from otp_codes where target = $1 and created_at > now() - interval '10 minutes'",
    [target],
  );
  if ((recent?.n ?? 0) >= 5) throw new Error("Too many codes requested. Please wait a few minutes.");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await q("insert into otp_codes (target, code_hash, expires_at) values ($1, $2, now() + make_interval(mins => $3))", [
    target,
    sha(target + code),
    OTP_MINUTES,
  ]);
  await sendOtp(target, code);
  return showDevOtp() ? { devCode: code } : {};
}

/** Verifies a code; on success returns (creating if needed) the account. */
export async function verifyOtp(target: string, kind: "phone" | "email", code: string, name?: string): Promise<User | null> {
  const row = await one<{ id: string; code_hash: string; attempts: number }>(
    "select id, code_hash, attempts from otp_codes where target = $1 and used_at is null and expires_at > now() order by created_at desc limit 1",
    [target],
  );
  if (!row || row.attempts >= OTP_MAX_ATTEMPTS) return null;
  const ok = timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(sha(target + code.trim())));
  if (!ok) {
    await q("update otp_codes set attempts = attempts + 1 where id = $1", [row.id]);
    return null;
  }
  await q("update otp_codes set used_at = now() where id = $1", [row.id]);
  const col = kind === "phone" ? "phone" : "email";
  return one<User>(
    `insert into users (${col}, name) values ($1, $2)
     on conflict (${col}) do update set name = coalesce(users.name, excluded.name)
     returning id, name, phone, email, role, salon_id`,
    [target, name?.trim() || null],
  );
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function checkPassword(pw: string, stored: string | null): Promise<boolean> {
  if (!stored?.startsWith("scrypt$")) return false;
  const [, saltHex, keyHex] = stored.split("$");
  const key = await scrypt(pw, Buffer.from(saltHex, "hex"), 64);
  return timingSafeEqual(key, Buffer.from(keyHex, "hex"));
}

export async function staffLogin(email: string, pw: string): Promise<User | null> {
  const u = await one<User & { password_hash: string | null }>(
    "select id, name, phone, email, role, salon_id, password_hash from users where email = $1 and role in ('staff','owner')",
    [email.trim().toLowerCase()],
  );
  if (!u || !(await checkPassword(pw, u.password_hash))) return null;
  return { id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role, salon_id: u.salon_id };
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await q("insert into sessions (id, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))", [
    sha(token),
    userId,
    SESSION_DAYS,
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return one<User>(
    "select u.id, u.name, u.phone, u.email, u.role, u.salon_id from sessions s join users u on u.id = s.user_id where s.id = $1 and s.expires_at > now()",
    [sha(token)],
  );
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q("update sessions set expires_at = now() where id = $1", [sha(token)]);
  jar.set(COOKIE, "", { path: "/", maxAge: 0 });
}

export async function requireStaff(): Promise<User> {
  const u = await currentUser();
  if (!u || (u.role !== "staff" && u.role !== "owner")) throw new Error("FORBIDDEN");
  return u;
}

/** Salon scope: owners see everything; staff only their own salon. */
export function canSeeSalon(u: User, salonId: string | null | undefined): boolean {
  return u.role === "owner" || (!!salonId && u.salon_id === salonId);
}
