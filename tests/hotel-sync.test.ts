import { describe, it, expect, beforeEach } from "vitest";
import { testDb } from "./helpers";
import { seedDatabase } from "@/lib/db/seed";
import { runHotelSync } from "@/lib/sync/hotels";
import type { Db } from "@/lib/db";
import type { HotelProviderAdapter, ProviderOffer, ProviderProperty } from "@/lib/providers/types";
import { ProviderError } from "@/lib/providers/types";

const NOW = new Date("2026-12-14T21:00:00Z"); // 00:00 Asia/Qatar on 15 Dec
const NO_RETRY_DELAY = { attempts: 3, baseDelayMs: 0 };

function fakeAdapter(id: string, props: () => ProviderProperty[], offers: (ids: string[]) => ProviderOffer[], kind: HotelProviderAdapter["kind"] = "api"): HotelProviderAdapter & { calls: number } {
  const a = {
    id, name: id, kind, minRefreshHours: 12, requiredEnv: [], calls: 0,
    isConfigured: () => true,
    fetchProperties: async () => { a.calls++; return props(); },
    fetchOffers: async (_c: unknown, ids: string[]) => offers(ids),
  };
  return a;
}

const offer = (externalId: string, total: number): ProviderOffer => ({
  externalId, roomCode: "standard", roomName: "Standard King", mealPlan: "breakfast", cancellation: "free",
  basePrice: total - 50, taxesFees: 50, totalPrice: total, currency: "QAR", bookingUrl: `https://www.booking.com/hotel/qa/${externalId}.html`, availability: "available",
});

let db: Db;
beforeEach(async () => {
  db = await testDb();
  await seedDatabase(db, { demo: false });
  await db.query(`insert into tracked_searches (check_in, check_out, adults, children, rooms, reason) values ('2026-12-17','2026-12-19',2,0,1,'weekend')`);
});

describe("hotel sync engine", () => {
  it("creates hotels, stores verified live offers and records the run", async () => {
    const booking = fakeAdapter("booking", () => [{ externalId: "B1", name: "Test Pearl Hotel", lat: 25.37, lng: 51.55, stars: 5, guestRating: 8.9 }], (ids) => ids.map((i) => offer(i, 900)));
    const r = await runHotelSync(db, { trigger: "manual", adapters: [booking], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    expect(r.status).toBe("success");
    expect(r.providers[0]).toMatchObject({ status: "success", hotelsCreated: 1, offersRefreshed: 1 });
    const offers = await db.query<{ data_status: string; verify_status: string; total_price: number }>(`select data_status, verify_status, total_price from hotel_offers`);
    expect(offers).toEqual([{ data_status: "live", verify_status: "verified", total_price: 900 }]);
    const runs = await db.query<{ status: string }>(`select status from hotel_sync_runs`);
    expect(runs[0].status).toBe("success");
  });

  it("never overwrites stored data with blanks from a later sync", async () => {
    let call = 0;
    const booking = fakeAdapter("booking", () => (call++ === 0
      ? [{ externalId: "B1", name: "Test Pearl Hotel", phone: "+974 4000 0000", stars: 5, description: "Original" }]
      : [{ externalId: "B1", name: "Test Pearl Hotel", phone: "", stars: undefined, description: "  " }]), () => []);
    await runHotelSync(db, { trigger: "manual", adapters: [booking], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    await runHotelSync(db, { trigger: "manual", adapters: [booking], env: {}, retry: NO_RETRY_DELAY, now: new Date(NOW.getTime() + 60000) });
    const [h] = await db.query<{ phone: string; star_rating: number; description_en: string }>(`select phone, star_rating, description_en from hotels`);
    expect(h).toEqual({ phone: "+974 4000 0000", star_rating: 5, description_en: "Original" });
  });

  it("dedupes the same hotel across providers by name and location", async () => {
    const booking = fakeAdapter("booking", () => [{ externalId: "B1", name: "Test Pearl Hotel", lat: 25.37, lng: 51.55 }], (ids) => ids.map((i) => offer(i, 900)));
    const agoda = fakeAdapter("agoda", () => [{ externalId: "A9", name: "TEST  pearl hotel", lat: 25.3701, lng: 51.5501 }], (ids) => ids.map((i) => ({ ...offer(i, 870), bookingUrl: "https://www.agoda.com/x" })));
    await runHotelSync(db, { trigger: "manual", adapters: [booking, agoda], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    const hotels = await db.query(`select id from hotels`);
    const refs = await db.query(`select provider_id from hotel_provider_refs`);
    const offers = await db.query(`select provider_id from hotel_offers`);
    expect(hotels).toHaveLength(1);
    expect(refs).toHaveLength(2);
    expect(offers).toHaveLength(2);
  });

  it("isolates a failing provider, retries, keeps data and marks its prices unverified", async () => {
    const booking = fakeAdapter("booking", () => [{ externalId: "B1", name: "Test Pearl Hotel" }], (ids) => ids.map((i) => offer(i, 900)));
    const agoda = fakeAdapter("agoda", () => [{ externalId: "A1", name: "Other Hotel" }], (ids) => ids.map((i) => ({ ...offer(i, 700), bookingUrl: "https://www.agoda.com/x" })));
    await runHotelSync(db, { trigger: "manual", adapters: [booking, agoda], env: {}, retry: NO_RETRY_DELAY, now: NOW });

    const failingAgoda = fakeAdapter("agoda", () => { throw new ProviderError("HTTP 503", true, 503); }, () => []);
    const r = await runHotelSync(db, { trigger: "manual", adapters: [booking, failingAgoda], env: {}, retry: NO_RETRY_DELAY, now: new Date(NOW.getTime() + 60000) });
    expect(r.status).toBe("partial");
    const agodaRes = r.providers.find((p) => p.providerId === "agoda")!;
    expect(agodaRes.status).toBe("failed");
    expect(agodaRes.attempts).toBe(3);
    expect(failingAgoda.calls).toBe(3);
    expect(r.providers.find((p) => p.providerId === "booking")!.status).toBe("success");

    const offers = await db.query<{ provider_id: string; verify_status: string; total_price: number }>(`select provider_id, verify_status, total_price from hotel_offers order by provider_id`);
    expect(offers).toEqual([
      { provider_id: "agoda", verify_status: "failed", total_price: 700 }, // kept, never replaced with invented prices
      { provider_id: "booking", verify_status: "verified", total_price: 900 },
    ]);
    expect(await db.query(`select 1 from hotels where name_en = 'Other Hotel'`)).toHaveLength(1);
    const notes = await db.query<{ title: string }>(`select title from admin_notifications`);
    expect(notes.map((n) => n.title)).toContain("Hotel sync failed for agoda");
  });

  it("does not retry non-retryable errors", async () => {
    const bad = fakeAdapter("booking", () => { throw new ProviderError("HTTP 401", false, 401); }, () => []);
    const r = await runHotelSync(db, { trigger: "manual", adapters: [bad], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    expect(r.providers[0]).toMatchObject({ status: "failed", attempts: 1 });
  });

  it("runs each scheduled slot once and skips unconfigured or disabled providers", async () => {
    const booking = fakeAdapter("booking", () => [], () => []);
    const unconfigured = { ...fakeAdapter("expedia", () => [], () => []), isConfigured: () => false, requiredEnv: ["EXPEDIA_RAPID_KEY"] };
    await db.query(`update hotel_providers set enabled = false where id = 'agoda'`);
    const disabled = fakeAdapter("agoda", () => [], () => []);
    const first = await runHotelSync(db, { trigger: "cron", adapters: [booking, unconfigured, disabled], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    expect(first.slot).toBe("2026-12-15T00:00+03:00");
    expect(first.providers.map((p) => p.status)).toEqual(["success", "not_configured", "skipped"]);
    expect(disabled.calls).toBe(0);
    const again = await runHotelSync(db, { trigger: "cron", adapters: [booking], env: {}, now: new Date(NOW.getTime() + 20 * 60000) });
    expect(again.status).toBe("skipped");
  });

  it("refuses a second manual run while one is running, without touching the schedule", async () => {
    await db.query(`insert into hotel_sync_runs (trigger, status, started_at) values ('manual','running',$1)`, [NOW.toISOString()]);
    const booking = fakeAdapter("booking", () => [], () => []);
    const manual = await runHotelSync(db, { trigger: "manual", adapters: [booking], env: {}, now: new Date(NOW.getTime() + 60000) });
    expect(manual.status).toBe("skipped");
    const cron = await runHotelSync(db, { trigger: "cron", adapters: [booking], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    expect(cron.status).toBe("success");
  });

  it("expires offers the provider stops returning", async () => {
    let first = true;
    const booking = fakeAdapter("booking", () => [{ externalId: "B1", name: "Test Pearl Hotel" }], (ids) => (first ? ids.map((i) => offer(i, 900)) : []));
    await runHotelSync(db, { trigger: "manual", adapters: [booking], env: {}, retry: NO_RETRY_DELAY, now: NOW });
    first = false;
    await runHotelSync(db, { trigger: "manual", adapters: [booking], env: {}, retry: NO_RETRY_DELAY, now: new Date(NOW.getTime() + 3600000) });
    const [o] = await db.query<{ verify_status: string }>(`select verify_status from hotel_offers`);
    expect(o.verify_status).toBe("expired");
  });
});
