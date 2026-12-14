import "server-only";
import { getDb } from "@/lib/db";
import { AREA_BY_SLUG, DOHA_AREAS } from "@/lib/content/areas";
import type { StayQuery } from "@/lib/providers/links";
import { ensureOffersForQuery } from "@/lib/sync/hotels";
import { addDays, defaultStay, isIsoDate, nightsBetween, qatarDate } from "@/lib/util/time";
import { distanceKm } from "@/lib/util/format";
import { buildComparison, isComparable, offerFreshness, recommend, valueScore, type HotelSummary, type OfferRow } from "./model";

export const SORTS = ["value", "cheapest", "rating", "popular", "luxury"] as const;
export type Sort = (typeof SORTS)[number];

export interface HotelFilters {
  destination: string;
  q: StayQuery;
  minPrice?: number;
  maxPrice?: number;
  stars: number[];
  minRating?: number;
  types: string[];
  amenities: string[];
  freeCancel: boolean;
  sort: Sort;
  near?: { lat: number; lng: number; radiusKm: number; label?: string };
  invalidDates?: boolean;
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? v.split(",") : []).filter(Boolean);
const int = (v: string | undefined, d: number, min: number, max: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};

/** Parse + sanitise search parameters (never trust the URL). */
export function parseHotelFilters(sp: SP, now = new Date()): HotelFilters {
  const def = defaultStay(now);
  const today = qatarDate(now);
  let checkIn = one(sp.checkin);
  let checkOut = one(sp.checkout);
  let invalidDates = false;
  if (!isIsoDate(checkIn) || checkIn < today) checkIn = isIsoDate(checkIn) ? today : def.checkIn;
  if (!isIsoDate(checkOut) || checkOut <= checkIn) {
    if (isIsoDate(checkOut)) invalidDates = true;
    checkOut = addDays(checkIn, Math.max(1, nightsBetween(def.checkIn, def.checkOut)));
  }
  if (nightsBetween(checkIn, checkOut) > 30) checkOut = addDays(checkIn, 30);
  const adults = int(one(sp.adults), 2, 1, 30);
  const rooms = Math.min(int(one(sp.rooms), 1, 1, 10), adults);
  const children = int(one(sp.children), 0, 0, 10);
  const destination = one(sp.destination);
  const sort = one(sp.sort) as Sort;
  const num = (v: string | undefined) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : undefined);
  return {
    destination: destination && AREA_BY_SLUG[destination] ? destination : "doha",
    q: { checkIn, checkOut, adults, children, rooms },
    minPrice: num(one(sp.min)),
    maxPrice: num(one(sp.max)),
    stars: many(sp.stars).map(Number).filter((n) => n >= 1 && n <= 5),
    minRating: num(one(sp.rating)),
    types: many(sp.type).filter((t) => ["budget", "luxury", "family", "beachfront", "romantic", "business"].includes(t)),
    amenities: many(sp.amen).filter((a) => /^[a-z_]+$/.test(a)),
    freeCancel: one(sp.freecancel) === "1",
    sort: SORTS.includes(sort) ? sort : "value",
    invalidDates,
  };
}

export function filtersToParams(f: HotelFilters, overrides: Record<string, string | undefined> = {}) {
  const p = new URLSearchParams();
  p.set("destination", f.destination);
  p.set("checkin", f.q.checkIn);
  p.set("checkout", f.q.checkOut);
  p.set("adults", String(f.q.adults));
  p.set("children", String(f.q.children));
  p.set("rooms", String(f.q.rooms));
  if (f.minPrice) p.set("min", String(f.minPrice));
  if (f.maxPrice) p.set("max", String(f.maxPrice));
  if (f.stars.length) p.set("stars", f.stars.join(","));
  if (f.minRating) p.set("rating", String(f.minRating));
  if (f.types.length) p.set("type", f.types.join(","));
  if (f.amenities.length) p.set("amen", f.amenities.join(","));
  if (f.freeCancel) p.set("freecancel", "1");
  if (f.sort !== "value") p.set("sort", f.sort);
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined) p.delete(k);
    else p.set(k, v);
  }
  return p.toString();
}

interface HotelRow {
  id: string; slug: string; name_en: string; name_ar: string; area: string; lat: number | null; lng: number | null; star_rating: number | null;
  guest_rating: number | null; review_count: number | null; categories: string[]; amenities: string[] | null; images: HotelSummary["images"];
  popularity: number; is_demo: boolean; is_sponsored: boolean; info_updated_at: string | null;
}

const OFFER_COLS = `o.id, o.hotel_id, o.provider_id, p.name as provider_name, o.room_code, o.room_name, o.meal_plan, o.cancellation, o.cancellation_text,
  o.free_cancel_until, o.base_price, o.taxes_fees, o.total_price, o.price_per_night, o.currency, o.booking_url, o.promotion_text, o.availability,
  o.data_status, o.verify_status, o.last_verified_at, o.expires_at, to_char(o.check_in,'YYYY-MM-DD') as check_in`;

export async function loadOffers(q: StayQuery, hotelIds?: string[]): Promise<OfferRow[]> {
  const db = await getDb();
  const params: unknown[] = [q.checkIn, q.checkOut, q.adults, q.children, q.rooms];
  let where = "";
  if (hotelIds) {
    params.push(hotelIds);
    where = ` and o.hotel_id = any($6)`;
  }
  const rows = await db.query<OfferRow>(
    `select ${OFFER_COLS} from hotel_offers o join hotel_providers p on p.id = o.provider_id
     where o.check_in = $1 and o.check_out = $2 and o.adults = $3 and o.children = $4 and o.rooms = $5 and p.enabled${where}`,
    params,
  );
  return rows.map(normaliseDates);
}

function normaliseDates<T extends { last_verified_at: unknown; expires_at: unknown; free_cancel_until?: unknown }>(r: T): T {
  const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : (v as string | null));
  return { ...r, last_verified_at: iso(r.last_verified_at), expires_at: iso(r.expires_at), free_cancel_until: iso(r.free_cancel_until) };
}

async function loadHotels(where = "h.status = 'active'", params: unknown[] = []): Promise<HotelRow[]> {
  const db = await getDb();
  const rows = await db.query<HotelRow>(
    `select h.id, h.slug, h.name_en, h.name_ar, h.area, h.lat, h.lng, h.star_rating, h.guest_rating, h.review_count, h.categories,
       h.images, h.popularity, h.is_demo, h.is_sponsored, h.info_updated_at,
       coalesce((select array_agg(amenity_code order by amenity_code) from hotel_amenities a where a.hotel_id = h.id), '{}') as amenities
     from hotels h where ${where}`,
    params,
  );
  return rows.map((r) => ({ ...r, info_updated_at: r.info_updated_at ? new Date(r.info_updated_at).toISOString() : null }));
}

export function summarise(h: HotelRow, offers: OfferRow[], now = new Date()): HotelSummary {
  const mine = offers.filter((o) => o.hotel_id === h.id);
  const comparable = mine.filter((o) => isComparable(o, now));
  const best = [...comparable].sort((a, b) => a.price_per_night - b.price_per_night)[0];
  const nonExpired = mine.filter((o) => offerFreshness(o, now) !== "expired");
  return {
    ...h,
    amenities: h.amenities ?? [],
    images: Array.isArray(h.images) ? h.images : [],
    minNightly: best ? best.price_per_night : null,
    minTotal: best ? best.total_price : null,
    currency: best?.currency ?? "QAR",
    priceFreshness: best ? offerFreshness(best, now) : nonExpired.length ? offerFreshness(nonExpired[0], now) : null,
    priceVerifiedAt: best?.last_verified_at ?? null,
    offerCount: comparable.length,
    providerCount: new Set(comparable.map((o) => o.provider_id)).size,
    hasFreeCancellation: comparable.some((o) => o.cancellation === "free"),
    hasBreakfast: comparable.some((o) => o.meal_plan !== "room_only") || h.amenities?.includes("breakfast") === true,
    bestOfferId: best?.id ?? null,
    bestProvider: best?.provider_name ?? null,
  };
}

export async function searchHotels(f: HotelFilters) {
  const db = await getDb();
  await ensureOffersForQuery(db, f.q);
  const areaList = f.destination === "doha" && !f.near ? DOHA_AREAS : [f.destination];
  const rows = f.near ? await loadHotels() : await loadHotels(`h.status = 'active' and h.area = any($1)`, [areaList]);
  const offers = await loadOffers(f.q, rows.map((r) => r.id));
  const now = new Date();
  let list = rows.map((r) => summarise(r, offers, now));
  if (f.near) {
    list = list
      .filter((h) => h.lat != null && h.lng != null)
      .map((h) => ({ ...h, distanceKm: Math.round(distanceKm(f.near!, { lat: h.lat!, lng: h.lng! }) * 10) / 10 }))
      .filter((h) => h.distanceKm! <= f.near!.radiusKm);
  }
  const all = list;
  list = list.filter((h) => {
    if (f.minPrice && (h.minNightly == null || h.minNightly < f.minPrice)) return false;
    if (f.maxPrice && (h.minNightly == null || h.minNightly > f.maxPrice)) return false;
    if (f.stars.length && !f.stars.includes(Math.round(h.star_rating ?? 0))) return false;
    if (f.minRating && (h.guest_rating ?? 0) < f.minRating) return false;
    if (f.types.length && !f.types.every((t) => h.categories.includes(t))) return false;
    if (f.amenities.length && !f.amenities.every((a) => (a === "breakfast" ? h.hasBreakfast : h.amenities.includes(a)))) return false;
    if (f.freeCancel && !h.hasFreeCancellation) return false;
    return true;
  });
  const loc = (area: string) => AREA_BY_SLUG[area]?.locationScore ?? 0.5;
  const priced = list.filter((h) => h.minNightly != null);
  const score = new Map(list.map((h) => [h.id, valueScore(h, priced, loc(h.area))]));
  const cmp: Record<Sort, (a: HotelSummary, b: HotelSummary) => number> = {
    value: (a, b) => (score.get(b.id)! - score.get(a.id)!),
    cheapest: (a, b) => (a.minNightly ?? 1e12) - (b.minNightly ?? 1e12),
    rating: (a, b) => (b.guest_rating ?? 0) - (a.guest_rating ?? 0) || (b.review_count ?? 0) - (a.review_count ?? 0),
    popular: (a, b) => b.popularity - a.popularity || (b.review_count ?? 0) - (a.review_count ?? 0),
    luxury: (a, b) => (b.star_rating ?? 0) - (a.star_rating ?? 0) || (b.minNightly ?? 0) - (a.minNightly ?? 0),
  };
  list.sort((a, b) => (a.minNightly == null ? 1 : 0) - (b.minNightly == null ? 1 : 0) || cmp[f.sort](a, b));
  if (f.near && f.sort === "value") list.sort((a, b) => (a.minNightly == null ? 1 : 0) - (b.minNightly == null ? 1 : 0) || (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  const recommendations = recommend(all, loc);
  return { hotels: list, total: all.length, recommendations };
}

export async function getHotel(slug: string) {
  const rows = await loadHotels(`h.slug = $1 and h.status = 'active'`, [slug]);
  if (!rows[0]) return null;
  const db = await getDb();
  const [detail] = await db.query<Record<string, unknown>>(`select * from hotels where id = $1`, [rows[0].id]);
  const rooms = await db.query<{ code: string; name_en: string; name_ar: string; description_en: string; max_occupancy: number | null; bed_type: string | null }>(
    `select code, name_en, name_ar, description_en, max_occupancy, bed_type from room_categories where hotel_id = $1 order by array_position(array['standard','deluxe','family','suite','villa'], code)`,
    [rows[0].id],
  );
  const providers = await db.query<{ provider_id: string; name: string }>(
    `select r.provider_id, p.name from hotel_provider_refs r join hotel_providers p on p.id = r.provider_id where r.hotel_id = $1`, [rows[0].id],
  );
  return { row: rows[0], detail, rooms, providers };
}

export async function hotelOffersFor(hotelId: string, q: StayQuery) {
  const db = await getDb();
  await ensureOffersForQuery(db, q);
  const offers = await loadOffers(q, [hotelId]);
  return { offers, comparison: buildComparison(offers) };
}

export async function getOffer(id: string) {
  const db = await getDb();
  const rows = await db.query<OfferRow & { check_out: string; adults: number; children: number; rooms: number; slug: string; area: string }>(
    `select ${OFFER_COLS}, to_char(o.check_out,'YYYY-MM-DD') as check_out, o.adults, o.children, o.rooms, h.slug, h.area
     from hotel_offers o join hotel_providers p on p.id = o.provider_id join hotels h on h.id = o.hotel_id where o.id = $1`,
    [id],
  );
  return rows[0] ? normaliseDates(rows[0]) : null;
}

export async function featuredHotels(q: StayQuery) {
  const res = await searchHotels({ destination: "doha", q, stars: [], types: [], amenities: [], freeCancel: false, sort: "value", near: { lat: 25.3, lng: 51.5, radiusKm: 200 } });
  return res;
}

export async function hotelsForMap() {
  const rows = await loadHotels();
  return rows.filter((r) => r.lat != null).map((r) => ({ slug: r.slug, name_en: r.name_en, name_ar: r.name_ar, lat: r.lat!, lng: r.lng!, stars: r.star_rating, is_demo: r.is_demo }));
}
