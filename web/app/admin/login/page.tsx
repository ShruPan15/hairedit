import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { currentUser, createSession, staffLogin } from "@/lib/auth";
import { one, q } from "@/lib/db";

export const metadata: Metadata = { title: "Staff sign-in", robots: { index: false } };

async function login(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "");
  const key = "staff-login:" + email.toLowerCase();
  const n = await one<{ n: number }>("select count(*)::int n from rate_limits where bucket = $1 and hit_at > now() - interval '15 minutes'", [key]);
  if ((n?.n ?? 0) >= 8) redirect("/admin/login?error=" + encodeURIComponent("Too many attempts. Try again in 15 minutes."));
  const u = await staffLogin(email, String(form.get("password") ?? ""));
  if (!u) {
    await q("insert into rate_limits (bucket) values ($1)", [key]);
    redirect("/admin/login?error=" + encodeURIComponent("Email or password is wrong."));
  }
  await createSession(u.id);
  redirect("/admin");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await currentUser();
  if (u && u.role !== "client") redirect("/admin");
  const { error } = await searchParams;
  return (
    <main className="admin-login">
      <div className="admin-login-card stack">
        <Image src="/brand/logo-dark.png" alt="Hair Edit" width={1176} height={468} style={{ height: 48, width: "auto" }} />
        <h1 className="h3">Staff sign-in</h1>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <form action={login} className="form-grid">
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" className="input" autoComplete="username" required /></div>
          <div className="field"><label htmlFor="pw">Password</label><input id="pw" name="password" type="password" className="input" autoComplete="current-password" required /></div>
          <button className="btn btn-dark">Sign in</button>
        </form>
      </div>
    </main>
  );
}
