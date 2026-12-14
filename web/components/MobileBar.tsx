import Link from "next/link";
import { Icon } from "./Icons";
import { salonChatLink } from "@/lib/whatsapp";

export function MobileBar({ whatsapp }: { whatsapp: string | null }) {
  const wa = salonChatLink(whatsapp);
  return (
    <nav className="mobile-bar only-mobile" aria-label="Quick actions">
      <Link href="/book" className="mb-item mb-primary"><Icon name="calendar" size={22} /><span>Book</span></Link>
      <Link href="/shop" className="mb-item"><Icon name="bag" size={22} /><span>Shop</span></Link>
      <a href={wa ?? "/contact#whatsapp"} className="mb-item" {...(wa ? { target: "_blank", rel: "noopener" } : {})}>
        <Icon name="whatsapp" size={22} /><span>WhatsApp</span>
      </a>
    </nav>
  );
}
