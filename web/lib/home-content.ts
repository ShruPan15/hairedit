// Home page copy. Only facts Hair Edit has given us are written as facts.
// Anything unknown is `null` and shows on the page as a visible placeholder.
export const home = {
  location: "Vadodara",
  address: ["G/9 Nilkanth Gold", "Vasna–Bhayli Main Road", "Near Nilamber Bungalows 1", "Vadodara, Gujarat 390020"],
  mapQuery: "Hair Edit, G/9 Nilkanth Gold, Vasna-Bhayli Main Road, Vadodara, Gujarat 390020",
  owner: "Rishabh Valand",
  legacyYears: 80,
  salonCount: 7, // Vadodara plus six other locations
  ownerYearsExperience: null as number | null,
  ownerBio: null as string | null,
  ownerPhoto: null as string | null,
  // Demo image until Rishabh's portrait arrives: a Hair Edit stylist at work in the studio.
  ownerDemo: "/images/demo/stylist",
  otherLocations: null as string[] | null,
  hours: null as string | null,
  phone: null as string | null,
  googleReviewsUrl: null as string | null,

  services: [
    {
      n: "01", name: "Premium haircuts", icon: "scissors", href: "/services", img: "/images/demo/cut" as string | null,
      text: "Precision cuts shaped to your hair’s texture, fall and the way you wear it every day.",
      from: null as number | null,
    },
    {
      n: "02", name: "Hair colour", icon: "drop", href: "/services", img: "/images/demo/colour" as string | null,
      text: "Global colour, highlights and balayage, chosen to suit Indian skin tones and dark base colours.",
      from: null as number | null,
    },
    {
      n: "03", name: "Ammonia-free treatments", icon: "leaf", href: "/treatments", img: "/images/demo/treatment" as string | null,
      text: "Ammonia-free straightening and smoothening, always starting with a free consultation and strand test.",
      from: null as number | null,
    },
    {
      n: "04", name: "Facials", icon: "leaf", href: "/services", img: null as string | null,
      text: "Facials to complete your visit, in the same calm studio.",
      from: null as number | null,
    },
  ],

  // YouTube Shorts from Hair Edit's own channel.
  videos: [
    { id: "ZYGH4bStT3s", title: "The art of hands" },
    { id: "AOKRj5bDwq0", title: "A cut and blow-dry in the studio" },
    { id: "P3lbUE8S91g", title: "Layered cut with soft volume" },
    { id: "tBvc_2QQze4", title: "Inside the Hair Edit studio" },
    { id: "qxS71hF__fw", title: "Curls and a head massage" },
  ],

  // Senior artists: names, roles and photos to be supplied by Hair Edit.
  artists: [null, null, null, null] as ({ name: string; role: string; photo: string | null } | null)[],

  // Real client reviews only, added with permission.
  testimonials: [] as { quote: string; name: string }[],

  studio: [
    { src: "/images/salon/studio-mirrors", w: 1080, h: 1330, alt: "Hair Edit studio: arched mirrors, olive-green chairs and palms" },
    { src: "/images/salon/wash-lounge", w: 1400, h: 933, alt: "Wash lounge with olive-green reclining chairs" },
    { src: "/images/salon/reception", w: 810, h: 1080, alt: "The Hair Edit reception desk with the gold logo" },
    { src: "/images/salon/product-arch", w: 830, h: 1110, alt: "Glass shelves of hair care products in an arched alcove" },
  ],
};
