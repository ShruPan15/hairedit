import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHead } from "@/components/Todo";
import { SignInForm } from "@/components/SignInForm";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const dest = next?.startsWith("/") && !next.startsWith("//") ? next : "/account";
  if (await currentUser()) redirect(dest);
  return (
    <div className="wrap page" style={{ maxWidth: 560 }}>
      <PageHead eyebrow="Account" title="Sign in or join" lede="Members get a discount on products, and can manage bookings online. It's free." />
      <SignInForm next={dest} askName />
    </div>
  );
}
