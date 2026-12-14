import { describe, it, expect } from "vitest";
import { testDb } from "./helpers";
import { seedDatabase, seedDemoHotels } from "@/lib/db/seed";

describe("seed", () => {
  it("seeds reference data and demo hotels through the sync engine", async () => {
    const db = await testDb();
    await seedDatabase(db, { demo: true });
    await seedDemoHotels(db);
    const h = await db.query<{ n: number }>("select count(*)::int n from hotels");
    const o = await db.query<{ n: number }>("select count(*)::int n from hotel_offers where data_status='demo'");
    const e = await db.query<{ n: number }>("select count(*)::int n from events");
    const d = await db.query<{ n: number }>("select count(*)::int n from destinations");
    console.log(h, o, e, d);
    expect(h[0].n).toBe(20);
    expect(o[0].n).toBeGreaterThan(100);
  });
});
