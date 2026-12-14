import { DEMO_HOTELS } from "@/lib/content/demo-hotels";
import { AREA_BY_SLUG } from "@/lib/content/areas";
import { providerSearchUrl, type LinkProviderId, type StayQuery } from "./links";
import type { HotelProviderAdapter, MealPlan, ProviderOffer, RoomCode, Cancellation } from "./types";

/** Deterministic pseudo-random number in [0,1) from a string (stable demo prices per day). */
export function seeded(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

const ROOM_FACTOR: Record<RoomCode, number> = { standard: 1, deluxe: 1.25, suite: 1.9, family: 1.45, villa: 2.3 };
const ROOM_NAME: Record<RoomCode, string> = { standard: "Standard Double Room", deluxe: "Deluxe King Room", suite: "One-Bedroom Suite", family: "Family Room", villa: "Private Villa / Tent" };
const DEMO_SELLERS: LinkProviderId[] = ["booking", "agoda", "expedia", "hotelscom", "tripcom"];

/**
 * Demo provider – generates clearly-labelled demonstration offers for the fictional sample hotels.
 * Offers are stored with data_status = 'demo' and are never shown as verified.
 * Each demo offer links to the REAL provider search for the same area, dates and guests.
 */
export const demoProvider: HotelProviderAdapter = {
  id: "demo",
  name: "Demo data generator",
  kind: "demo",
  minRefreshHours: 12,
  requiredEnv: [],
  isConfigured: (env) => env.DEMO_MODE !== "false",
  async fetchProperties() {
    return DEMO_HOTELS.map((h) => ({
      externalId: h.slug,
      name: h.en,
      nameAr: h.ar,
      description: h.descEn,
      area: h.area,
      address: `${AREA_BY_SLUG[h.area]?.en ?? h.area}, Qatar (sample address)`,
      lat: h.lat,
      lng: h.lng,
      stars: h.stars,
      guestRating: h.rating,
      reviewCount: h.reviews,
      amenities: h.amenities,
      rooms: h.rooms.map((code) => ({ code, name: ROOM_NAME[code], maxOccupancy: code === "family" || code === "villa" ? 4 : code === "suite" ? 3 : 2 })),
      checkInFrom: "15:00",
      checkOutUntil: "12:00",
      childPolicy: "Children of all ages are welcome (sample policy).",
      extraBedPolicy: "Extra beds on request, subject to availability (sample policy).",
    }));
  },
  async fetchOffers(_ctx, externalIds, q) {
    const out: ProviderOffer[] = [];
    const nights = Math.max(1, Math.round((Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000));
    let weekendNights = 0;
    for (let i = 0; i < nights; i++) {
      const dow = new Date(Date.parse(q.checkIn) + i * 86400000).getUTCDay();
      if (dow === 4 || dow === 5) weekendNights++;
    }
    const today = new Date().toISOString().slice(0, 10);
    for (const id of externalIds) {
      const h = DEMO_HOTELS.find((x) => x.slug === id);
      if (!h) continue;
      const term = `${AREA_BY_SLUG[h.area]?.searchTerm ?? "Doha, Qatar"}`;
      const guestsPerRoom = Math.ceil((q.adults + q.children) / q.rooms);
      const rooms = h.rooms.filter((r) => guestsPerRoom <= 2 || r === "family" || r === "suite" || r === "villa");
      for (const room of rooms.length ? rooms : h.rooms) {
        for (const seller of DEMO_SELLERS) {
          const r = seeded(`${h.slug}|${seller}|${room}|${q.checkIn}|${today}`);
          if (r < 0.18) continue; // not every site sells every room
          const meal: MealPlan = h.amenities.includes("breakfast") && r > 0.45 ? "breakfast" : "room_only";
          const cancellation: Cancellation = r > 0.6 ? "free" : r > 0.35 ? "non_refundable" : "partial";
          const nightly = h.basePrice * ROOM_FACTOR[room] * (0.9 + r * 0.22) * (meal === "breakfast" ? 1.08 : 1) * (cancellation === "free" ? 1.05 : 1);
          const base = Math.round(nightly * nights * q.rooms + nightly * 0.15 * weekendNights);
          const taxes = seller === "agoda" || seller === "tripcom" ? null : Math.round(base * 0.1);
          out.push({
            providerId: seller,
            externalId: h.slug,
            roomCode: room,
            roomName: ROOM_NAME[room],
            mealPlan: meal,
            cancellation,
            cancellationText: cancellation === "free" ? "Free cancellation until 48 hours before check-in (demo)" : undefined,
            basePrice: base,
            taxesFees: taxes,
            totalPrice: base + (taxes ?? 0),
            currency: "QAR",
            bookingUrl: providerSearchUrl(seller, term, q),
            promotion: r > 0.9 ? "Sample promotion: 3rd night discount" : undefined,
            availability: r > 0.85 ? "limited" : "available",
          });
        }
      }
    }
    return out;
  },
};
