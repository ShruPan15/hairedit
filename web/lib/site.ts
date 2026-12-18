// Static site copy. Business data (salons, services, prices, offers, contact details) lives in
// the database and is edited in Admin.
export const site = {
  name: "Hair Edit",
  // Fallback until a link is saved in Admin.
  // From Hair Edit's Google Maps listing.
  phone: "+91 98987 81921",
  hours: "Open daily, 10 am – 10 pm",
  instagram: { handle: "@hairedit._", url: "https://www.instagram.com/hairedit._/" },
  // Generated mood images (allowed: hero/mood only, never gallery, results or products).
  images: {
    hero: "https://d8j0ntlcm91z4.cloudfront.net/user_3Mop7duySPan9W4cFNQPJmn2JGQ/hf_20261214_104048_07955ff5-e0f1-4c6c-bf28-33e54a04e73d.png",
    salon: "https://d8j0ntlcm91z4.cloudfront.net/user_3Mop7duySPan9W4cFNQPJmn2JGQ/hf_20261214_104049_852a3a8e-0130-4f13-a092-b72d47f2a8a2.png",
  },
  brands: ["L'Oréal Professionnel", "Kérastase", "Moroccanoil"],
  nav: [
    { href: "/about", label: "About" },
    { href: "/gallery", label: "Gallery" },
    { href: "/services", label: "Services" },
    { href: "/locations", label: "Locations" },
    { href: "/shop", label: "Shop" },
  ],
};

export type Maybe = string | { todo: true; label: string };
export const TODO = (label: string) => ({ todo: true as const, label });
export const orTodo = (v: string | null | undefined, label: string): Maybe => (v ? v : TODO(label));
