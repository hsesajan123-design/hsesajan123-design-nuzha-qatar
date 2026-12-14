import { describe, it, expect } from "vitest";
import { parseIcs, parseRss, parseJsonFeed } from "@/lib/events/parse";
import { parseSmartQuery } from "@/lib/search/parse";
import { hotelSyncSlot, nextHotelSyncTimes, defaultStay, nightsBetween, isIsoDate } from "@/lib/util/time";
import { providerSearchUrl, isAllowedRedirect } from "@/lib/providers/links";
import { offerFreshness, buildComparison, type OfferRow } from "@/lib/hotels/model";

describe("event feed parsers", () => {
  it("ICS: floating times are Qatar local, UTC respected, foreign TZIDs refused, all-day end inclusive", () => {
    const r = parseIcs([
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT", "UID:a", "SUMMARY:Local", "DTSTART:20261218T190000", "END:VEVENT",
      "BEGIN:VEVENT", "UID:b", "SUMMARY:Utc", "DTSTART:20261218T160000Z", "END:VEVENT",
      "BEGIN:VEVENT", "UID:c", "SUMMARY:Foreign", "DTSTART;TZID=Europe/London:20261218T190000", "END:VEVENT",
      "BEGIN:VEVENT", "UID:d", "SUMMARY:All day", "DTSTART;VALUE=DATE:20261218", "DTEND;VALUE=DATE:20261219", "STATUS:CANCELLED", "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n"));
    expect(r.events.map((e) => e.start.toISOString())).toEqual(["2026-12-18T16:00:00.000Z", "2026-12-18T16:00:00.000Z", "2026-12-17T21:00:00.000Z"]);
    expect(r.skipped.map((s) => s.id)).toEqual(["c"]);
    const allDay = r.events[2];
    expect(allDay.allDay).toBe(true);
    expect(allDay.status).toBe("cancelled");
    expect(allDay.end!.toISOString()).toBe("2026-12-18T20:59:00.000Z");
  });

  it("RSS: only items with ev:startdate become events", () => {
    const r = parseRss(`<rss><channel>
      <item><title>Dhow Festival</title><guid>1</guid><ev:startdate>2026-12-20</ev:startdate><ev:location>Katara</ev:location></item>
      <item><title>News: new museum wing</title><guid>2</guid></item>
    </channel></rss>`);
    expect(r.events).toHaveLength(1);
    expect(r.events[0]).toMatchObject({ title: "Dhow Festival", allDay: true, venueText: "Katara" });
    expect(r.skipped[0].id).toBe("2");
  });

  it("JSON: keeps stated prices only and never invents missing ones", () => {
    const r = parseJsonFeed(JSON.stringify({ events: [
      { id: "1", title: "Concert", start: "2026-12-20T20:00:00+03:00", price_min: 150, status: "postponed" },
      { id: "2", title: "Expo", start: "2026-12-21" },
      { id: "3", title: "Bad date", start: "soon" },
    ] }));
    expect(r.events[0]).toMatchObject({ priceMin: 150, status: "postponed" });
    expect(r.events[1].priceMin).toBeUndefined();
    expect(r.events[1].isFree).toBeUndefined();
    expect(r.skipped).toHaveLength(1);
  });
});

describe("smart search", () => {
  it("routes hotel, event and explore queries in English and Arabic", () => {
    expect(parseSmartQuery("family hotels with pool under QAR 500")).toMatchObject({ target: "hotels", params: { max: "500", type: "family", amen: "pool" } });
    expect(parseSmartQuery("hotels near Lusail Stadium").params).toMatchObject({ venue: "lusail-stadium" });
    expect(parseSmartQuery("free events this weekend")).toMatchObject({ target: "events", params: { when: "weekend", price: "free" } });
    expect(parseSmartQuery("فعاليات مجانية اليوم")).toMatchObject({ target: "events", params: { when: "today", price: "free" } });
    expect(parseSmartQuery("activities for children").path).toBe("/explore/collections/family");
  });
});

describe("schedule helpers", () => {
  it("maps cron invocations to the 00:00 and 12:00 Qatar slots, tolerating late Vercel runs", () => {
    expect(hotelSyncSlot(new Date("2026-12-14T21:00:00Z"))).toBe("2026-12-15T00:00+03:00");
    expect(hotelSyncSlot(new Date("2026-12-14T21:58:00Z"))).toBe("2026-12-15T00:00+03:00");
    expect(hotelSyncSlot(new Date("2026-12-15T09:05:00Z"))).toBe("2026-12-15T12:00+03:00");
    expect(hotelSyncSlot(new Date("2026-12-15T05:00:00Z"))).toBeNull();
    expect(nextHotelSyncTimes(new Date("2026-12-14T12:00:00Z")).map((d) => d.toISOString())).toEqual(["2026-12-14T21:00:00.000Z", "2026-12-15T09:00:00.000Z"]);
  });
  it("defaults to a Thursday–Saturday stay", () => {
    const s = defaultStay(new Date("2026-12-14T09:00:00Z")); // Monday
    expect(s).toEqual({ checkIn: "2026-12-17", checkOut: "2026-12-19" });
    expect(nightsBetween(s.checkIn, s.checkOut)).toBe(2);
    expect(isIsoDate("2026-02-30x")).toBe(false);
  });
});

describe("provider links", () => {
  const q = { checkIn: "2026-12-17", checkOut: "2026-12-19", adults: 2, children: 1, rooms: 1, childAges: [6] };
  it("preserves dates and occupancy in every provider deep link", () => {
    const b = new URL(providerSearchUrl("booking", "Lusail, Qatar", q, { BOOKING_AFFILIATE_ID: "123" }));
    expect(b.searchParams.get("checkin")).toBe("2026-12-17");
    expect(b.searchParams.get("group_adults")).toBe("2");
    expect(b.searchParams.getAll("age")).toEqual(["6"]);
    expect(b.searchParams.get("aid")).toBe("123");
    for (const p of ["agoda", "expedia", "hotelscom", "tripcom"] as const) {
      const u = providerSearchUrl(p, "Doha", q, {});
      expect(decodeURIComponent(u)).toMatch(/2026-12-17|2026\/12\/17/);
      expect(isAllowedRedirect(u)).toBe(true);
    }
  });
  it("refuses redirects to unknown hosts", () => {
    expect(isAllowedRedirect("https://evil.example/booking.com")).toBe(false);
    expect(isAllowedRedirect("javascript:alert(1)")).toBe(false);
  });
});

describe("price comparison", () => {
  const now = new Date("2026-12-14T12:00:00Z");
  const base: OfferRow = {
    id: "1", hotel_id: "h", provider_id: "booking", provider_name: "Booking.com", room_code: "standard", room_name: "Std", meal_plan: "breakfast",
    cancellation: "free", cancellation_text: null, free_cancel_until: null, base_price: 800, taxes_fees: 100, total_price: 900, price_per_night: 450,
    currency: "QAR", booking_url: "https://www.booking.com/x", promotion_text: null, availability: "available", data_status: "live",
    verify_status: "verified", last_verified_at: "2026-12-14T09:00:00Z", expires_at: null, check_in: "2026-12-17",
  };
  it("labels freshness", () => {
    expect(offerFreshness(base, now)).toBe("verified");
    expect(offerFreshness({ ...base, last_verified_at: "2026-12-13T09:00:00Z" }, now)).toBe("pending");
    expect(offerFreshness({ ...base, verify_status: "failed" }, now)).toBe("failed");
    expect(offerFreshness({ ...base, data_status: "demo" }, now)).toBe("demo");
  });
  it("only highlights the lowest verified price among like-for-like offers", () => {
    const offers: OfferRow[] = [
      base,
      { ...base, id: "2", provider_id: "agoda", total_price: 850 },
      { ...base, id: "3", provider_id: "expedia", total_price: 700, verify_status: "failed" }, // cheaper but unverified
      { ...base, id: "4", provider_id: "tripcom", total_price: 600, meal_plan: "room_only" }, // not comparable to breakfast
    ];
    const { groups, lowestOverall } = buildComparison(offers, now);
    const breakfast = groups.find((g) => g.meal_plan === "breakfast")!;
    expect(breakfast.lowest).toBe(850);
    expect(breakfast.offers.filter((o) => o.isLowest).map((o) => o.id)).toEqual(["2"]);
    expect(groups).toHaveLength(2);
    expect(lowestOverall!.id).toBe("4");
  });
});
