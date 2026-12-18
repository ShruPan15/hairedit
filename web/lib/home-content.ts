import { site } from "@/lib/site";
// Home page copy. Only facts Hair Edit has given us are written as facts.
// Anything unknown is `null` and shows on the page as a visible placeholder.
export const home = {
  location: "Vadodara",
  address: ["G/9 Nilkanth Gold", "Vasna–Bhayli Main Road", "Near Nilamber Bungalows 1", "Vadodara, Gujarat 390020"],
  mapQuery: "Hair Edit, G/9 Nilkanth Gold, Vasna-Bhayli Main Road, Vadodara, Gujarat 390020",
  owner: "Rishabh Valand",
  legacyYears: 80,
  salonCount: 7, // signature locations: Vadodara plus six others
  ownerYearsExperience: null as number | null,
  ownerBio: null as string | null,
  ownerPhoto: null as string | null,
  // Demo image until Rishabh's portrait arrives: a Hair Edit stylist at work in the studio.
  ownerDemo: "/images/demo/stylist",
  otherLocations: null as string[] | null,
  hours: site.hours as string | null,
  phone: site.phone as string | null,
  // Hair Edit on Google Maps (directions and reviews).
  mapsUrl: "https://maps.app.goo.gl/NZA5se4B74iLKEAA8",
  googleReviewsUrl: "https://maps.app.goo.gl/NZA5se4B74iLKEAA8" as string | null,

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
  testimonials: [
    { quote: "Excellent service and a great overall experience! The hairstylist is highly knowledgeable, professional, and attentive. Definitely recommend this salon!", name: "Kaif M.", stars: 5 },
    { quote: "I had a really good haircut experience at Hair Edit. Bhargavi is really kind and efficient, the results were great too. Definitely recommend her specifically.", name: "Disha G.", stars: 5 },
    { quote: "Excellent blow dry from Rishab. Excellent manners and very experienced. Slick designed saloon. Very impressive.", name: "Neena K.", stars: 5 },
  ] as { quote: string; name: string; stars: number }[],

  // Thumbnails in the services section (client-supplied reference images, demo only).
  serviceThumbs: [
    { src: "/images/demo/svc-waves", alt: "Soft waves with caramel highlights" },
    { src: "/images/demo/svc-highlights", alt: "Long layered waves with caramel highlights" },
    { src: "/images/demo/svc-brush-treatment", alt: "A treatment brushed through the lengths" },
    { src: "/images/demo/svc-bob", alt: "An angled bob with caramel highlights" },
    { src: "/images/demo/svc-foam", alt: "Hair in a rich lather" },
  ],
  // Price menu columns: Women with Facial below; Skin; Men with D-Tan below.
  menuColumns: [["Women", "Facial"], ["Skin"], ["Men", "D-Tan"]],

  // Service menu, from Hair Edit's own price list (INR).
  menu: [
    { title: "Women", items: [
      ["Hair craft", 899], ["Basic hair wash", 399], ["Premium hair wash", 499], ["Blow dry", 350],
      ["Ironing", 799], ["2-inch touch-up", 1200], ["Hair ritual", 2700], ["Scalp care", 2199],
      ["Hair global", 4500], ["Highlights", 5500], ["Nanoplastia", 8500], ["Bluetox", 6500],
    ] },
    { title: "Men", items: [
      ["Hair craft", 350], ["Hair wash", 200], ["Beard craft", 250], ["Hair colour", 999],
      ["Beard colour", 599], ["Hair ritual", 2199], ["Head massage", 999], ["Scalp care", 1799],
    ] },
    { title: "Facial", items: [
      ["Clean-up", 1299], ["O3+ Radiant Glow", 2999], ["O3+ Brightening", 2999], ["O3+ Tanning", 2999],
      ["O3+ Vitamin C", 2999], ["Skin polishing", 3999],
    ] },
    { title: "Skin", items: [
      ["Eyebrow", 60], ["Underarms stripless", 350], ["Full arms lipo", 499], ["Half arms lipo", 250],
      ["Full legs lipo", 699], ["Half legs lipo", 399], ["Full front lipo", 700], ["Half front lipo", 350],
      ["Full back lipo", 700], ["Half back lipo", 350], ["Full body lipo", 4000], ["Upper lip stripless", 199],
      ["Chin stripless", 199], ["Face stripless", 699], ["Sidelock stripless", 299],
    ] },
    { title: "D-Tan", items: [
      ["Face", 599], ["Underarms", 399], ["Neck", 299], ["Half hand", 599], ["Full hand", 999],
      ["Half leg", 599], ["Full leg", 999], ["Full body", 5999],
    ] },
  ] as { title: string; items: [string, number][] }[],

  // Demo images from the inspiration set until Hair Edit's own work is photographed. Shown uncropped.
  gallery: [
    { src: "/images/demo/g-cut", alt: "Soft brunette waves (demo image)" },
    { src: "/images/demo/g-waves", alt: "Soft waves with caramel highlights on a mid-length cut (demo image)" },
    { src: "/images/demo/g-brush", alt: "A round-brush blow-dry (demo image)" },
    { src: "/images/demo/g-bob", alt: "An angled bob with caramel highlights (demo image)" },
    { src: "/images/demo/g-foam", alt: "Wavy hair with lather (demo image)" },
    { src: "/images/demo/g-treatment", alt: "A smoothing treatment being applied (demo image)" },
    { src: "/images/demo/g-shade", alt: "Choosing a shade from a colour chart (demo image)" },
    { src: "/images/demo/g-mix", alt: "Colour developer being poured into a mixing bowl (demo image)" },
  ],

  // Hair Edit's own studio photos, retouched (straightened, decluttered, relit). Same room and furniture.
  studio: [
    { src: "/images/salon/studio-mirrors", w: 1600, h: 1197, alt: "Hair Edit studio: arched mirrors, olive-green chairs and palms" },
    { src: "/images/salon/reception", w: 1600, h: 2138, alt: "The Hair Edit reception desk with the gold logo" },
    { src: "/images/salon/wash-lounge", w: 1600, h: 2138, alt: "Wash lounge with olive-green reclining chairs" },
    { src: "/images/salon/product-arch", w: 1600, h: 2138, alt: "A lit arched alcove with glass shelves" },
  ],
};
