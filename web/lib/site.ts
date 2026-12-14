// Single source of site content for the design phase.
// Everything wrapped in TODO() is a visible placeholder until the owner supplies it.
// In the build phase this moves into the database and becomes editable in Admin.

export const TODO = (label: string) => ({ todo: true as const, label });
export type Maybe = string | { todo: true; label: string };

export const site = {
  name: "Hair Edit",
  currency: "INR",
  whatsappNumber: TODO("WhatsApp business number with country code") as Maybe,
  email: TODO("Contact email") as Maybe,
  socials: TODO("Social links") as Maybe,
  offer: TODO("Current offer text and end date") as Maybe,
  // Generated mood images (allowed: hero/mood only, never gallery, results or products).
  images: {
    hero: "https://d8j0ntlcm91z4.cloudfront.net/user_3Mop7duySPan9W4cFNQPJmn2JGQ/hf_20261214_104048_07955ff5-e0f1-4c6c-bf28-33e54a04e73d.png",
    salon: "https://d8j0ntlcm91z4.cloudfront.net/user_3Mop7duySPan9W4cFNQPJmn2JGQ/hf_20261214_104049_852a3a8e-0130-4f13-a092-b72d47f2a8a2.png",
  },
  brands: ["L'Oréal Professionnel", "Kérastase", "Moroccanoil"],
  nav: [
    { href: "/services", label: "Services" },
    { href: "/locations", label: "Locations" },
    { href: "/treatments", label: "Treatments" },
    { href: "/shop", label: "Shop" },
    { href: "/gallery", label: "Gallery" },
    { href: "/contact", label: "Contact" },
  ],
};

// Service categories shown on Home. Names are generic categories; prices/durations stay
// placeholders until the owner's price list is entered.
export const popularServices = [
  { slug: "cut-style", name: "Cut & style", icon: "scissors" },
  { slug: "colour", name: "Colour & balayage", icon: "drop" },
  { slug: "ammonia-free-straightening", name: "Ammonia-free straightening", icon: "comb", consult: true },
  { slug: "care", name: "Hair spa & care", icon: "leaf" },
] as const;

export const salons = [
  { id: "salon-1", name: TODO("Salon name"), address: TODO("Address"), hours: TODO("Opening hours") },
  { id: "salon-2", name: TODO("Salon name"), address: TODO("Address"), hours: TODO("Opening hours") },
];
