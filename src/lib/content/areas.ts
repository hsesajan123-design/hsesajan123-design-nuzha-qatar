/** Qatar destinations used by hotel search. Coordinates are approximate area centres. */
export interface Area {
  slug: string;
  en: string;
  ar: string;
  lat: number;
  lng: number;
  /** Text used for provider search deep links. */
  searchTerm: string;
  /** Relative convenience score for visitors (0–1): transport links, attractions within reach. */
  locationScore: number;
}

export const AREAS: Area[] = [
  { slug: "doha", en: "Doha (all areas)", ar: "الدوحة (جميع المناطق)", lat: 25.2854, lng: 51.531, searchTerm: "Doha, Qatar", locationScore: 0.85 },
  { slug: "west-bay", en: "West Bay", ar: "الخليج الغربي", lat: 25.324, lng: 51.531, searchTerm: "West Bay, Doha, Qatar", locationScore: 0.9 },
  { slug: "lusail", en: "Lusail", ar: "لوسيل", lat: 25.41, lng: 51.52, searchTerm: "Lusail, Qatar", locationScore: 0.8 },
  { slug: "the-pearl", en: "The Pearl-Qatar", ar: "اللؤلؤة - قطر", lat: 25.368, lng: 51.551, searchTerm: "The Pearl, Doha, Qatar", locationScore: 0.8 },
  { slug: "msheireb", en: "Msheireb & Souq Waqif", ar: "مشيرب وسوق واقف", lat: 25.286, lng: 51.528, searchTerm: "Msheireb, Doha, Qatar", locationScore: 0.95 },
  { slug: "corniche", en: "Corniche & Old Doha", ar: "الكورنيش والدوحة القديمة", lat: 25.298, lng: 51.53, searchTerm: "Corniche, Doha, Qatar", locationScore: 0.9 },
  { slug: "al-sadd", en: "Al Sadd", ar: "السد", lat: 25.284, lng: 51.49, searchTerm: "Al Sadd, Doha, Qatar", locationScore: 0.7 },
  { slug: "airport", en: "Old Airport & Al Matar", ar: "المطار القديم", lat: 25.262, lng: 51.56, searchTerm: "Old Airport, Doha, Qatar", locationScore: 0.6 },
  { slug: "al-wakrah", en: "Al Wakrah", ar: "الوكرة", lat: 25.1715, lng: 51.6034, searchTerm: "Al Wakrah, Qatar", locationScore: 0.55 },
  { slug: "sealine", en: "Sealine & Mesaieed", ar: "سيلين ومسيعيد", lat: 24.88, lng: 51.51, searchTerm: "Mesaieed, Qatar", locationScore: 0.35 },
  { slug: "al-khor", en: "Al Khor", ar: "الخور", lat: 25.6839, lng: 51.5058, searchTerm: "Al Khor, Qatar", locationScore: 0.35 },
  { slug: "north", en: "North Qatar & Zubarah", ar: "شمال قطر والزبارة", lat: 25.85, lng: 51.2, searchTerm: "Al Shamal, Qatar", locationScore: 0.25 },
];

export const AREA_BY_SLUG = Object.fromEntries(AREAS.map((a) => [a.slug, a]));

/** Doha sub-areas: searching "doha" includes these. */
export const DOHA_AREAS = ["west-bay", "msheireb", "corniche", "al-sadd", "airport", "the-pearl", "doha"];

export function areaName(slug: string, lang: "en" | "ar") {
  const a = AREA_BY_SLUG[slug];
  return a ? a[lang] : slug;
}
