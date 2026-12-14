/** Pure hotel logic: freshness labels, like-for-like comparison and NUZHA Best Value scoring. */
import { hoursSince } from "@/lib/util/time";

export interface OfferRow {
  id: string;
  hotel_id: string;
  provider_id: string;
  provider_name: string;
  room_code: string;
  room_name: string;
  meal_plan: string;
  cancellation: string;
  cancellation_text: string | null;
  free_cancel_until: string | null;
  base_price: number;
  taxes_fees: number | null;
  total_price: number;
  price_per_night: number;
  currency: string;
  booking_url: string;
  promotion_text: string | null;
  availability: string;
  data_status: "live" | "cached" | "demo";
  verify_status: "verified" | "pending" | "failed" | "expired";
  last_verified_at: string | null;
  expires_at: string | null;
  check_in: string;
}

export type Freshness = "verified" | "pending" | "failed" | "expired" | "demo";

export const VERIFIED_WINDOW_HOURS = 13;

/** Never present a stale price as verified. */
export function offerFreshness(o: Pick<OfferRow, "data_status" | "verify_status" | "last_verified_at" | "expires_at">, now = new Date()): Freshness {
  if (o.verify_status === "expired") return "expired";
  if (o.expires_at && Date.parse(o.expires_at) < now.getTime() && o.data_status !== "demo") return "expired";
  if (o.data_status === "demo") return "demo";
  if (o.verify_status === "failed") return "failed";
  const age = hoursSince(o.last_verified_at, now);
  if (o.verify_status === "verified" && age !== null && age <= VERIFIED_WINDOW_HOURS) return "verified";
  return "pending";
}

/** Offers that may be used in comparisons: verified live offers, or demo offers (always labelled). */
export function isComparable(o: OfferRow, now = new Date()) {
  const f = offerFreshness(o, now);
  return (f === "verified" || f === "demo") && o.availability !== "sold_out";
}

export interface ComparisonGroup {
  key: string;
  room_code: string;
  meal_plan: string;
  cancellation: string;
  offers: (OfferRow & { freshness: Freshness; isLowest: boolean })[];
  lowest: number | null;
}

/** Group offers by equivalent room category + meal plan + cancellation (dates/occupancy are already fixed by the query). */
export function buildComparison(offers: OfferRow[], now = new Date()): { groups: ComparisonGroup[]; lowestOverall: (OfferRow & { freshness: Freshness }) | null } {
  const groups = new Map<string, ComparisonGroup>();
  for (const o of offers) {
    const key = `${o.room_code}|${o.meal_plan}|${o.cancellation}`;
    if (!groups.has(key)) groups.set(key, { key, room_code: o.room_code, meal_plan: o.meal_plan, cancellation: o.cancellation, offers: [], lowest: null });
    groups.get(key)!.offers.push({ ...o, freshness: offerFreshness(o, now), isLowest: false });
  }
  let lowestOverall: (OfferRow & { freshness: Freshness }) | null = null;
  for (const g of groups.values()) {
    g.offers.sort((a, b) => rankFresh(a.freshness) - rankFresh(b.freshness) || a.total_price - b.total_price);
    const eligible = g.offers.filter((o) => isComparable(o, now));
    if (eligible.length) {
      const min = Math.min(...eligible.map((o) => o.total_price));
      g.lowest = min;
      for (const o of g.offers) if (isComparable(o, now) && o.total_price === min) o.isLowest = true;
      const best = eligible.find((o) => o.total_price === min)!;
      if (!lowestOverall || best.total_price < lowestOverall.total_price) lowestOverall = best;
    }
  }
  const order = ["standard", "deluxe", "family", "suite", "villa"];
  return {
    groups: [...groups.values()].sort((a, b) => order.indexOf(a.room_code) - order.indexOf(b.room_code) || (a.lowest ?? 1e12) - (b.lowest ?? 1e12)),
    lowestOverall,
  };
}

function rankFresh(f: Freshness) {
  return { verified: 0, demo: 1, pending: 2, failed: 3, expired: 4 }[f];
}

export interface HotelSummary {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  area: string;
  lat: number | null;
  lng: number | null;
  star_rating: number | null;
  guest_rating: number | null;
  review_count: number | null;
  categories: string[];
  amenities: string[];
  images: { url: string; alt?: string; credit?: string }[];
  popularity: number;
  is_demo: boolean;
  is_sponsored: boolean;
  info_updated_at: string | null;
  // pricing for the current query
  minNightly: number | null;
  minTotal: number | null;
  currency: string;
  priceFreshness: Freshness | null;
  priceVerifiedAt: string | null;
  offerCount: number;
  providerCount: number;
  hasFreeCancellation: boolean;
  hasBreakfast: boolean;
  bestOfferId: string | null;
  bestProvider: string | null;
  distanceKm?: number;
}

export interface Recommendation {
  category: "budget" | "luxury" | "family" | "rated" | "beachfront" | "value";
  hotel: HotelSummary;
  reasons: { en: string; ar: string }[];
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * NUZHA Best Value score (0–1): guest rating 35%, price vs. peers of the same star class 25%,
 * hotel quality 15%, location 10%, facilities 10%, flexible cancellation 5%.
 * Sponsored hotels get no boost. Hotels without a comparable price cannot be recommended.
 */
export function valueScore(h: HotelSummary, peers: HotelSummary[], locationScore: number): number {
  if (h.minNightly == null) return 0;
  const sameClass = peers.filter((p) => p.minNightly != null && Math.round(p.star_rating ?? 0) === Math.round(h.star_rating ?? 0));
  const med = median((sameClass.length >= 3 ? sameClass : peers.filter((p) => p.minNightly != null)).map((p) => p.minNightly!));
  const priceScore = med ? Math.max(0, Math.min(1, 0.5 + (med - h.minNightly) / (2 * med))) : 0.5;
  const rating = (h.guest_rating ?? 6) / 10;
  const reviewsConfidence = Math.min(1, (h.review_count ?? 0) / 300);
  const quality = (h.star_rating ?? 3) / 5;
  const facilities = Math.min(1, h.amenities.length / 8);
  return 0.35 * rating * (0.7 + 0.3 * reviewsConfidence) + 0.25 * priceScore + 0.15 * quality + 0.1 * locationScore + 0.1 * facilities + 0.05 * (h.hasFreeCancellation ? 1 : 0);
}

export function recommend(hotels: HotelSummary[], locationScoreOf: (area: string) => number): Recommendation[] {
  const priced = hotels.filter((h) => h.minNightly != null && !h.is_sponsored);
  if (!priced.length) return [];
  const scored = priced.map((h) => ({ h, s: valueScore(h, priced, locationScoreOf(h.area)) }));
  const med = median(priced.map((h) => h.minNightly!));
  const picks: Recommendation[] = [];
  const used = new Set<string>();
  const take = (cat: Recommendation["category"], pool: typeof scored, by: (x: (typeof scored)[number]) => number, reasons: (h: HotelSummary) => Recommendation["reasons"]) => {
    const best = pool.filter((x) => !used.has(x.h.id)).sort((a, b) => by(b) - by(a))[0] ?? pool.sort((a, b) => by(b) - by(a))[0];
    if (!best) return;
    used.add(best.h.id);
    picks.push({ category: cat, hotel: best.h, reasons: reasons(best.h) });
  };
  const pct = (h: HotelSummary) => Math.round(((med - h.minNightly!) / med) * 100);
  const common = (h: HotelSummary) => {
    const r: Recommendation["reasons"] = [];
    if (h.guest_rating) r.push({ en: `Guest rating ${h.guest_rating.toFixed(1)}/10 from ${h.review_count ?? 0} reviews`, ar: `تقييم الضيوف ${h.guest_rating.toFixed(1)}/10 من ${h.review_count ?? 0} تقييم` });
    if (h.hasFreeCancellation) r.push({ en: "Free cancellation available", ar: "يتوفر إلغاء مجاني" });
    return r;
  };
  const cheaper = (h: HotelSummary): Recommendation["reasons"] =>
    pct(h) > 3 ? [{ en: `${pct(h)}% below the median nightly price for your search`, ar: `أقل بنسبة ${pct(h)}٪ من متوسط سعر الليلة في بحثك` }] : [];

  take("value", scored, (x) => x.s, (h) => [{ en: "Highest overall NUZHA value score: price, rating, quality, location and facilities combined", ar: "أعلى درجة قيمة من نُزهة: السعر والتقييم والجودة والموقع والمرافق معاً" }, ...cheaper(h), ...common(h)]);
  const budget = scored.filter((x) => x.h.minNightly! <= med && (x.h.guest_rating ?? 0) >= 7.5);
  take("budget", budget.length ? budget : scored, (x) => x.s - x.h.minNightly! / (med * 4), (h) => [{ en: "Well rated at a below-average price", ar: "تقييم جيد بسعر أقل من المتوسط" }, ...cheaper(h), ...common(h)]);
  const lux = scored.filter((x) => (x.h.star_rating ?? 0) >= 5 || x.h.categories.includes("luxury"));
  if (lux.length) take("luxury", lux, (x) => (x.h.guest_rating ?? 0) + x.h.amenities.length * 0.1, (h) => [{ en: `${h.star_rating}-star property with ${h.amenities.length} key facilities`, ar: `فندق ${h.star_rating} نجوم مع ${h.amenities.length} من المرافق الرئيسية` }, ...common(h)]);
  const fam = scored.filter((x) => x.h.categories.includes("family") || x.h.amenities.includes("kids_club"));
  if (fam.length) take("family", fam, (x) => x.s + (x.h.amenities.includes("pool") ? 0.05 : 0) + (x.h.amenities.includes("kids_club") ? 0.05 : 0), (h) => [{ en: [h.amenities.includes("pool") && "swimming pool", h.amenities.includes("kids_club") && "kids' club", "family rooms"].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase()), ar: [h.amenities.includes("pool") && "مسبح", h.amenities.includes("kids_club") && "نادي أطفال", "غرف عائلية"].filter(Boolean).join("، ") }, ...common(h)]);
  const rated = scored.filter((x) => (x.h.review_count ?? 0) >= 100);
  take("rated", rated.length ? rated : scored, (x) => x.h.guest_rating ?? 0, (h) => common(h));
  const beach = scored.filter((x) => x.h.categories.includes("beachfront") || x.h.amenities.includes("beach"));
  if (beach.length) take("beachfront", beach, (x) => x.s, (h) => [{ en: "Direct beach access", ar: "وصول مباشر إلى الشاطئ" }, ...cheaper(h), ...common(h)]);
  return picks;
}
