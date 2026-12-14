/**
 * Live provider adapters.
 *
 * STATUS: written against each provider's public API documentation, but NOT yet tested against the
 * real services because NUZHA does not have partner credentials yet. Each adapter stays inactive
 * ("not configured") until its environment variables are set, and the admin dashboard shows that.
 * After approval, run a manual sync from the admin dashboard and check the provider result before
 * relying on it.
 */
import { createHash } from "node:crypto";
import { AREA_BY_SLUG } from "@/lib/content/areas";
import { requestJson } from "./http";
import { providerSearchUrl, type StayQuery } from "./links";
import {
  ProviderError,
  type Cancellation,
  type HotelProviderAdapter,
  type MealPlan,
  type ProviderOffer,
  type ProviderProperty,
  type RoomCode,
} from "./types";

export function normaliseRoom(name: string): RoomCode {
  const n = name.toLowerCase();
  if (/villa|tent|chalet|bungalow/.test(n)) return "villa";
  if (/suite/.test(n)) return "suite";
  if (/family|connecting|quad|triple/.test(n)) return "family";
  if (/deluxe|superior|premium|executive|club/.test(n)) return "deluxe";
  return "standard";
}

export function normaliseMeal(s: string | undefined | null): MealPlan {
  const n = (s ?? "").toLowerCase();
  if (/all.?inclusive/.test(n)) return "all_inclusive";
  if (/full.?board/.test(n)) return "full_board";
  if (/half.?board|dinner/.test(n)) return "half_board";
  if (/breakfast/.test(n)) return "breakfast";
  return "room_only";
}

// ───────────────────────── Booking.com Demand API ─────────────────────────
// Docs: https://developers.booking.com/demand/docs  (requires Booking.com Affiliate Partner approval)
interface BookingSearchItem {
  id: number;
  url?: string;
  price?: { book?: number; base?: number; total?: number; charges?: number; display?: { chargeable?: number } };
  currency?: string;
  products?: {
    id: string;
    room?: number;
    policies?: { cancellation?: { type?: string; free_cancellation_until?: string }; meal_plan?: { plan?: string } };
    price?: { base?: number; total?: number; book?: number; charges?: number };
    inventory?: { available?: number };
  }[];
}
interface BookingDetailsItem {
  id: number;
  name?: { "en-gb"?: string; ar?: string } | string;
  location?: { address?: { "en-gb"?: string } | string; coordinates?: { latitude: number; longitude: number } };
  rating?: { stars?: number; review_score?: number; number_of_reviews?: number };
  photos?: { url?: { large?: string; standard?: string } }[];
  facilities?: { id: number; name?: string }[];
  rooms?: { id: number; name?: { "en-gb"?: string } | string; maximum_occupancy?: number }[];
  checkin_checkout_times?: { checkin_from?: string; checkout_to?: string };
  contacts?: { general?: { telephone?: string; email?: string } };
  url?: string;
}

const txt = (v: unknown): string | undefined =>
  typeof v === "string" ? v : v && typeof v === "object" ? ((v as Record<string, string>)["en-gb"] ?? Object.values(v as Record<string, string>)[0]) : undefined;

const BOOKING_FACILITY_MAP: Record<number, string> = { 433: "pool", 301: "pool", 107: "wifi", 2: "parking", 11: "gym", 54: "spa", 3: "restaurant" };

export const bookingProvider: HotelProviderAdapter = {
  id: "booking",
  name: "Booking.com",
  kind: "api",
  minRefreshHours: 12,
  requiredEnv: ["BOOKING_API_TOKEN", "BOOKING_AFFILIATE_ID"],
  isConfigured: (env) => Boolean(env.BOOKING_API_TOKEN && env.BOOKING_AFFILIATE_ID),
  async fetchProperties(ctx) {
    const base = ctx.env.BOOKING_API_BASE ?? "https://demandapi.booking.com/3.1";
    const headers = bookingHeaders(ctx.env);
    // 1. Find property ids around each area (search needs dates; use a near-term 1-night window).
    const ids = new Set<number>();
    const d = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const d2 = new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10);
    for (const slug of ctx.areas) {
      const a = AREA_BY_SLUG[slug];
      if (!a) continue;
      const res = await requestJson<{ data: BookingSearchItem[] }>(ctx.fetch, `${base}/accommodations/search`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          booker: { country: "qa", platform: "desktop" },
          checkin: d,
          checkout: d2,
          coordinates: { latitude: a.lat, longitude: a.lng, radius: 8 },
          guests: { number_of_adults: 2, number_of_rooms: 1 },
          rows: 100,
        }),
      });
      for (const it of res.data ?? []) ids.add(it.id);
    }
    if (ids.size === 0) return [];
    // 2. Fetch static details in batches of 100.
    const all = [...ids];
    const out: ProviderProperty[] = [];
    for (let i = 0; i < all.length; i += 100) {
      const res = await requestJson<{ data: BookingDetailsItem[] }>(ctx.fetch, `${base}/accommodations/details`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          accommodations: all.slice(i, i + 100),
          extras: ["description", "facilities", "photos", "policies", "rooms", "contacts"],
          languages: ["en-gb", "ar"],
        }),
      });
      for (const h of res.data ?? []) {
        out.push({
          externalId: String(h.id),
          name: txt(h.name),
          nameAr: typeof h.name === "object" ? h.name?.ar : undefined,
          address: txt(h.location?.address),
          lat: h.location?.coordinates?.latitude,
          lng: h.location?.coordinates?.longitude,
          stars: h.rating?.stars,
          guestRating: h.rating?.review_score,
          reviewCount: h.rating?.number_of_reviews,
          images: (h.photos ?? []).slice(0, 8).flatMap((p) => (p.url?.large ? [{ url: p.url.large, credit: "Booking.com" }] : [])),
          amenities: [...new Set((h.facilities ?? []).map((f) => BOOKING_FACILITY_MAP[f.id]).filter(Boolean))],
          rooms: (h.rooms ?? []).map((r) => ({ code: normaliseRoom(txt(r.name) ?? ""), name: txt(r.name) ?? "Room", maxOccupancy: r.maximum_occupancy })),
          checkInFrom: h.checkin_checkout_times?.checkin_from,
          checkOutUntil: h.checkin_checkout_times?.checkout_to,
          phone: h.contacts?.general?.telephone,
          email: h.contacts?.general?.email,
          providerUrl: h.url,
        });
      }
    }
    return out;
  },
  async fetchOffers(ctx, externalIds, q) {
    const base = ctx.env.BOOKING_API_BASE ?? "https://demandapi.booking.com/3.1";
    const out: ProviderOffer[] = [];
    for (let i = 0; i < externalIds.length; i += 100) {
      const res = await requestJson<{ data: BookingSearchItem[] }>(ctx.fetch, `${base}/accommodations/search`, {
        method: "POST",
        headers: bookingHeaders(ctx.env),
        body: JSON.stringify({
          booker: { country: "qa", platform: "desktop" },
          checkin: q.checkIn,
          checkout: q.checkOut,
          accommodations: externalIds.slice(i, i + 100).map(Number),
          guests: { number_of_adults: q.adults, number_of_rooms: q.rooms, children: q.childAges ?? Array(q.children).fill(8) },
          currency: "QAR",
          extras: ["extra_charges", "products"],
        }),
      });
      for (const it of res.data ?? []) {
        for (const p of it.products ?? []) {
          const total = p.price?.total ?? p.price?.book;
          if (total == null) continue;
          const cancel: Cancellation = p.policies?.cancellation?.type === "free_cancellation" ? "free" : p.policies?.cancellation?.type === "non_refundable" ? "non_refundable" : "unknown";
          const url = new URL(it.url ?? providerSearchUrl("booking", "Doha", q));
          url.searchParams.set("checkin", q.checkIn);
          url.searchParams.set("checkout", q.checkOut);
          url.searchParams.set("group_adults", String(q.adults));
          url.searchParams.set("no_rooms", String(q.rooms));
          url.searchParams.set("aid", ctx.env.BOOKING_AFFILIATE_ID ?? "");
          out.push({
            externalId: String(it.id),
            roomCode: "standard",
            roomName: `Room ${p.room ?? ""}`.trim(),
            mealPlan: normaliseMeal(p.policies?.meal_plan?.plan),
            cancellation: cancel,
            freeCancelUntil: p.policies?.cancellation?.free_cancellation_until,
            basePrice: p.price?.base ?? total,
            taxesFees: p.price?.charges ?? null,
            totalPrice: total,
            currency: it.currency ?? "QAR",
            bookingUrl: url.toString(),
            availability: (p.inventory?.available ?? 1) <= 2 ? "limited" : "available",
          });
        }
      }
    }
    return out;
  },
  async recheckOffer(ctx, externalId, q, offer) {
    const fresh = await this.fetchOffers(ctx, [externalId], q);
    return fresh.find((o) => o.mealPlan === offer.mealPlan && o.cancellation === offer.cancellation) ?? null;
  },
};

function bookingHeaders(env: Record<string, string | undefined>) {
  return {
    Authorization: `Bearer ${env.BOOKING_API_TOKEN}`,
    "X-Affiliate-Id": env.BOOKING_AFFILIATE_ID ?? "",
    "Content-Type": "application/json",
  };
}

// ───────────────────────── Expedia Group Rapid API (Expedia + Hotels.com inventory) ─────────────────────────
// Docs: https://developers.expediagroup.com/docs/products/rapid  (requires Expedia Group partner approval)
export function rapidAuthHeader(key: string, secret: string, now = Date.now()) {
  const ts = Math.floor(now / 1000);
  const sig = createHash("sha512").update(key + secret + ts).digest("hex");
  return `EAN APIKey=${key},Signature=${sig},timestamp=${ts}`;
}

interface RapidAvailability {
  property_id: string;
  rooms?: {
    id: string;
    room_name?: string;
    rates?: {
      id: string;
      refundable?: boolean;
      amenities?: Record<string, { name: string }>;
      cancel_penalties?: { start?: string }[];
      links?: { payment_options?: { href: string } };
      occupancy_pricing?: Record<string, { totals?: { inclusive?: { request_currency?: { value: string; currency: string } }; exclusive?: { request_currency?: { value: string } } } }>;
      available_rooms?: number;
    }[];
  }[];
}

export const expediaProvider: HotelProviderAdapter = {
  id: "expedia",
  name: "Expedia Group (Expedia, Hotels.com)",
  kind: "api",
  minRefreshHours: 12,
  requiredEnv: ["EXPEDIA_RAPID_KEY", "EXPEDIA_RAPID_SECRET"],
  isConfigured: (env) => Boolean(env.EXPEDIA_RAPID_KEY && env.EXPEDIA_RAPID_SECRET),
  async fetchProperties(ctx) {
    const base = ctx.env.EXPEDIA_RAPID_BASE ?? "https://api.ean.com/v3";
    const url = new URL(`${base}/properties/content`);
    url.searchParams.set("language", "en-US");
    url.searchParams.set("supply_source", "expedia");
    url.searchParams.set("country_code", "QA");
    const data = await requestJson<Record<string, {
      property_id: string; name?: string; address?: { line_1?: string; city?: string }; location?: { coordinates?: { latitude: number; longitude: number } };
      ratings?: { property?: { rating?: string }; guest?: { overall?: string; count?: number } }; images?: { links?: { "1000px"?: { href: string } } }[];
      amenities?: Record<string, { name: string }>; rooms?: Record<string, { name?: string }>; checkin?: { begin_time?: string }; checkout?: { time?: string }; phone?: string;
    }>>(ctx.fetch, url.toString(), { headers: { Authorization: rapidAuthHeader(ctx.env.EXPEDIA_RAPID_KEY!, ctx.env.EXPEDIA_RAPID_SECRET!), Accept: "application/json" } });
    return Object.values(data).map((p) => ({
      externalId: p.property_id,
      name: p.name,
      address: [p.address?.line_1, p.address?.city].filter(Boolean).join(", ") || undefined,
      lat: p.location?.coordinates?.latitude,
      lng: p.location?.coordinates?.longitude,
      stars: p.ratings?.property?.rating ? Number(p.ratings.property.rating) : undefined,
      // Rapid guest ratings are on a 0–5 scale; convert to 0–10.
      guestRating: p.ratings?.guest?.overall ? Number(p.ratings.guest.overall) * 2 : undefined,
      reviewCount: p.ratings?.guest?.count,
      images: (p.images ?? []).slice(0, 8).flatMap((i) => (i.links?.["1000px"]?.href ? [{ url: i.links["1000px"].href, credit: "Expedia Group" }] : [])),
      amenities: Object.values(p.amenities ?? {}).map((a) => a.name.toLowerCase()).flatMap((n) =>
        /pool/.test(n) ? ["pool"] : /wifi|internet/.test(n) ? ["wifi"] : /parking/.test(n) ? ["parking"] : /fitness|gym/.test(n) ? ["gym"] : /spa/.test(n) ? ["spa"] : /breakfast/.test(n) ? ["breakfast"] : []),
      rooms: Object.values(p.rooms ?? {}).map((r) => ({ code: normaliseRoom(r.name ?? ""), name: r.name ?? "Room" })),
      checkInFrom: p.checkin?.begin_time,
      checkOutUntil: p.checkout?.time,
      phone: p.phone,
    }));
  },
  async fetchOffers(ctx, externalIds, q) {
    const base = ctx.env.EXPEDIA_RAPID_BASE ?? "https://api.ean.com/v3";
    const out: ProviderOffer[] = [];
    const occupancy = rapidOccupancy(q);
    for (let i = 0; i < externalIds.length; i += 250) {
      const url = new URL(`${base}/properties/availability`);
      url.searchParams.set("checkin", q.checkIn);
      url.searchParams.set("checkout", q.checkOut);
      url.searchParams.set("currency", "QAR");
      url.searchParams.set("country_code", "QA");
      url.searchParams.set("language", "en-US");
      url.searchParams.set("rate_plan_count", "4");
      url.searchParams.set("sales_channel", "website");
      url.searchParams.set("sales_environment", "hotel_only");
      for (const o of occupancy) url.searchParams.append("occupancy", o);
      for (const id of externalIds.slice(i, i + 250)) url.searchParams.append("property_id", id);
      const data = await requestJson<RapidAvailability[]>(ctx.fetch, url.toString(), {
        headers: { Authorization: rapidAuthHeader(ctx.env.EXPEDIA_RAPID_KEY!, ctx.env.EXPEDIA_RAPID_SECRET!), Accept: "application/json" },
      });
      for (const p of data ?? []) {
        for (const room of p.rooms ?? []) {
          for (const rate of room.rates ?? []) {
            const occ = Object.values(rate.occupancy_pricing ?? {});
            const incl = occ.reduce((s, o) => s + Number(o.totals?.inclusive?.request_currency?.value ?? 0), 0);
            const excl = occ.reduce((s, o) => s + Number(o.totals?.exclusive?.request_currency?.value ?? 0), 0);
            if (!incl) continue;
            const amen = Object.values(rate.amenities ?? {}).map((a) => a.name).join(" ");
            for (const seller of ["expedia", "hotelscom"] as const) {
              out.push({
                providerId: seller,
                externalId: p.property_id,
                roomCode: normaliseRoom(room.room_name ?? ""),
                roomName: room.room_name ?? "Room",
                mealPlan: normaliseMeal(amen),
                cancellation: rate.refundable ? (rate.cancel_penalties?.length ? "partial" : "free") : "non_refundable",
                freeCancelUntil: rate.cancel_penalties?.[0]?.start,
                basePrice: excl || incl,
                taxesFees: excl ? Math.round((incl - excl) * 100) / 100 : null,
                totalPrice: incl,
                currency: "QAR",
                bookingUrl: providerSearchUrl(seller, p.property_id, q, ctx.env),
                availability: (rate.available_rooms ?? 5) <= 2 ? "limited" : "available",
              });
            }
          }
        }
      }
    }
    return out;
  },
};

// ───────────────────────── Agoda Affiliate API ─────────────────────────
// Docs: Agoda Partners affiliate portal (requires Agoda affiliate approval + API key).
export const agodaProvider: HotelProviderAdapter = {
  id: "agoda",
  name: "Agoda",
  kind: "api",
  minRefreshHours: 12,
  requiredEnv: ["AGODA_SITE_ID", "AGODA_API_KEY"],
  isConfigured: (env) => Boolean(env.AGODA_SITE_ID && env.AGODA_API_KEY),
  async fetchProperties() {
    // Agoda's affiliate API returns prices only; property content comes from its downloadable
    // content feed, which is imported separately once access is granted.
    return [];
  },
  async fetchOffers(ctx, externalIds, q) {
    const url = ctx.env.AGODA_API_URL ?? "https://affiliateapi7643.agoda.com/affiliateservice/lt_v1";
    const res = await requestJson<{ results?: { hotelId: number; roomtypeName?: string; dailyRate?: number; crossedOutRate?: number; currency?: string; landingURL?: string; includeBreakfast?: boolean; freeCancellation?: boolean }[] }>(
      ctx.fetch, url, {
        method: "POST",
        headers: { Authorization: `${ctx.env.AGODA_SITE_ID}:${ctx.env.AGODA_API_KEY}`, "Content-Type": "application/json", "Accept-Encoding": "gzip,deflate" },
        body: JSON.stringify({
          criteria: {
            additional: { currency: "QAR", language: "en-us", occupancy: { numberOfAdult: q.adults, numberOfChildren: q.children } },
            checkInDate: q.checkIn,
            checkOutDate: q.checkOut,
            hotelId: externalIds.map(Number),
          },
        }),
      });
    const nights = Math.max(1, Math.round((Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000));
    return (res.results ?? []).filter((r) => r.dailyRate).map((r) => ({
      externalId: String(r.hotelId),
      roomCode: normaliseRoom(r.roomtypeName ?? ""),
      roomName: r.roomtypeName ?? "Room",
      mealPlan: r.includeBreakfast ? "breakfast" : "room_only",
      cancellation: r.freeCancellation ? "free" : "unknown",
      basePrice: r.dailyRate! * nights * q.rooms,
      taxesFees: null,
      totalPrice: r.dailyRate! * nights * q.rooms,
      currency: r.currency ?? "QAR",
      bookingUrl: r.landingURL ?? providerSearchUrl("agoda", "Doha", q, ctx.env),
      availability: "available",
    } satisfies ProviderOffer));
  },
};

// ───────────────────────── Link-only partners ─────────────────────────
function linkOnly(id: "tripcom" | "hotelscom", name: string, env: string[]): HotelProviderAdapter {
  return {
    id,
    name,
    kind: "affiliate_link",
    minRefreshHours: 24,
    requiredEnv: env,
    isConfigured: () => false, // no price API – visitors get a deep link with dates and guests instead
    async fetchProperties() { return []; },
    async fetchOffers() { return []; },
  };
}
export const tripcomProvider = linkOnly("tripcom", "Trip.com", ["TRIPCOM_ALLIANCE_ID", "TRIPCOM_SID"]);
export const hotelscomProvider = linkOnly("hotelscom", "Hotels.com", ["HOTELSCOM_AFFILIATE_ID"]);

/** Rapid occupancy strings: one per room, "adults" or "adults-childAge,childAge". */
export function rapidOccupancy(q: StayQuery): string[] {
  const ages = Array.from({ length: q.children }, (_, i) => q.childAges?.[i] ?? 8);
  return Array.from({ length: q.rooms }, (_, i) => {
    const adults = Math.floor(q.adults / q.rooms) + (i < q.adults % q.rooms ? 1 : 0);
    const kids = ages.filter((_, k) => k % q.rooms === i);
    return kids.length ? `${Math.max(1, adults)}-${kids.join(",")}` : String(Math.max(1, adults));
  });
}
export { ProviderError };
