import Link from "next/link";
import Image from "next/image";
import { staffOrLogin } from "@/lib/admin";
import { signOutAction } from "@/app/auth-actions";
import { AdminNav } from "./AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await staffOrLogin();
  const owner = u.role === "owner";
  const links = [
    { href: "/admin", label: "Today" },
    { href: "/admin/bookings/new", label: "Add booking" },
    { href: "/admin/clients", label: "Clients & consultations" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/gallery", label: "Gallery & consent" },
    { href: "/admin/salons", label: owner ? "Salons, hours & holidays" : "Salon hours & holidays" },
    ...(owner
      ? [
          { href: "/admin/artists", label: "Artists & schedules" },
          { href: "/admin/services", label: "Services & prices" },
          { href: "/admin/products", label: "Products & stock" },
          { href: "/admin/offers", label: "Offers" },
          { href: "/admin/messages", label: "Messages" },
          { href: "/admin/settings", label: "Settings & staff" },
        ]
      : []),
  ];
  return (
    <div className="admin-shell">
      <header className="admin-top">
        <Link href="/admin" aria-label="Admin home"><Image src="/brand/logo-light.png" alt="Hair Edit" width={1176} height={468} style={{ height: 30, width: "auto" }} /></Link>
        <span className="on-dark-muted admin-who">{u.name ?? u.email} · {owner ? "Owner" : "Salon staff"}</span>
        <div className="cluster">
          <Link className="btn btn-outline-light btn-sm" href="/" target="_blank">View site</Link>
          <form action={signOutAction}><button className="btn btn-outline-light btn-sm">Sign out</button></form>
        </div>
      </header>
      <AdminNav links={links} />
      <main id="main" className="admin-main">{children}</main>
    </div>
  );
}
