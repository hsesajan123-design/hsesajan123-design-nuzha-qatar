import { describe, it, expect, beforeEach } from "vitest";
import { testDb } from "./helpers";
import { seedDatabase } from "@/lib/db/seed";
import { runEventSync } from "@/lib/sync/events";
import type { Db } from "@/lib/db";

const NOW = new Date("2026-12-14T09:00:00Z");
const RETRY = { attempts: 2, baseDelayMs: 0 };

const ics = (events: string[]) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${events.join("")}END:VCALENDAR\r\n`;
const vevent = (uid: string, summary: string, start: string, extra = "") =>
  `BEGIN:VEVENT\r\nUID:${uid}\r\nSUMMARY:${summary}\r\nDTSTART:${start}\r\nLOCATION:Katara Cultural Village\r\nURL:https://www.katara.net/e/${uid}\r\n${extra}END:VEVENT\r\n`;

function feed(responses: Record<string, () => Response>) {
  const calls: string[] = [];
  const f = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    calls.push(`${init?.method ?? "GET"} ${u}`);
    const r = responses[u];
    if (r) return r();
    return new Response("ok", { status: 200 }); // link checks
  }) as typeof fetch;
  return { f, calls };
}

let db: Db;
let sourceId: string;
beforeEach(async () => {
  db = await testDb();
  await seedDatabase(db, { demo: false });
  await db.query(`delete from events`); // keep only events produced by the feeds under test
  const rows = await db.query<{ id: string }>(
    `insert into event_sources (slug, name, kind, url, trusted, auto_approve, refresh_hours) values ('test-ics','Test ICS','ics','https://feeds.example/qatar.ics',true,true,24) returning id`,
  );
  sourceId = rows[0].id;
});

const run = (f: typeof fetch, now = NOW) => runEventSync(db, { trigger: "manual", fetchImpl: f, env: {}, retry: RETRY, force: true, now, sourceIds: [sourceId] });

describe("event sync engine", () => {
  it("imports new events from a trusted ICS feed and logs undated items for review", async () => {
    const body = ics([vevent("e1", "Winter Jazz Night", "20261218T190000"), "BEGIN:VEVENT\r\nUID:e2\r\nSUMMARY:Announcement without date\r\nEND:VEVENT\r\n"]);
    const { f } = feed({ "https://feeds.example/qatar.ics": () => new Response(body) });
    const r = await run(f);
    expect(r.status).toBe("success");
    const ev = await db.query<{ title_en: string; start_at: Date; review_status: string; verification: string; venue_id: string | null }>(`select title_en, start_at, review_status, verification, venue_id from events`);
    expect(ev).toHaveLength(1);
    expect(ev[0].title_en).toBe("Winter Jazz Night");
    expect(new Date(ev[0].start_at).toISOString()).toBe("2026-12-18T16:00:00.000Z"); // 19:00 Qatar
    expect(ev[0].review_status).toBe("approved");
    expect(ev[0].verification).toBe("verified");
    expect(ev[0].venue_id).not.toBeNull(); // matched to Katara
    const logs = await db.query<{ message: string }>(`select message from scheduled_job_logs where level = 'warn'`);
    expect(logs.some((l) => l.message.includes("Announcement without date"))).toBe(true);
  });

  it("detects date changes (postponed), cancellations and events missing from the feed", async () => {
    let body = ics([vevent("e1", "Winter Jazz Night", "20261218T190000"), vevent("e2", "Desert Run", "20261219T060000"), vevent("e3", "Book Fair", "20261220T100000")]);
    const { f } = feed({ "https://feeds.example/qatar.ics": () => new Response(body) });
    await run(f);
    body = ics([vevent("e1", "Winter Jazz Night", "20261225T190000"), vevent("e2", "Desert Run", "20261219T060000", "STATUS:CANCELLED\r\n")]);
    const r = await run(f, new Date(NOW.getTime() + 3600000));
    expect(r.counters).toMatchObject({ postponed: 1, cancelled: 1 });
    const rows = await db.query<{ source_external_id: string; status: string; needs_review_reason: string | null }>(
      `select source_external_id, status, needs_review_reason from events order by source_external_id`,
    );
    expect(rows[0]).toMatchObject({ source_external_id: "e1", status: "postponed" });
    expect(rows[1]).toMatchObject({ source_external_id: "e2", status: "cancelled" });
    expect(rows[2].status).toBe("scheduled"); // never auto-deleted or auto-cancelled
    expect(rows[2].needs_review_reason).toMatch(/No longer listed/);
  });

  it("marks past events completed but keeps them as history", async () => {
    const body = ics([vevent("e1", "Past Gala", "20261215T190000")]);
    const { f } = feed({ "https://feeds.example/qatar.ics": () => new Response(body) });
    await run(f);
    await run(f, new Date("2026-12-20T09:00:00Z"));
    const rows = await db.query<{ status: string }>(`select status from events`);
    expect(rows).toEqual([{ status: "completed" }]);
  });

  it("skips cross-source duplicates (same title, same Qatar date)", async () => {
    const other = await db.query<{ id: string }>(`insert into event_sources (slug, name, kind, url, trusted) values ('other','Other','ics','https://feeds.example/other.ics',false) returning id`);
    const { f } = feed({
      "https://feeds.example/qatar.ics": () => new Response(ics([vevent("e1", "Winter Jazz Night", "20261218T190000")])),
      "https://feeds.example/other.ics": () => new Response(ics([vevent("x1", "WINTER JAZZ NIGHT", "20261218T200000")])),
    });
    await runEventSync(db, { trigger: "manual", fetchImpl: f, env: {}, retry: RETRY, force: true, now: NOW, sourceIds: [sourceId, other[0].id] });
    expect(await db.query(`select 1 from events`)).toHaveLength(1);
  });

  it("isolates a failing source and keeps existing events unchanged", async () => {
    let fail = false;
    const { f, calls } = feed({ "https://feeds.example/qatar.ics": () => (fail ? new Response("down", { status: 503 }) : new Response(ics([vevent("e1", "Winter Jazz Night", "20261218T190000")]))) });
    await run(f);
    fail = true;
    const r = await run(f, new Date(NOW.getTime() + 3600000));
    expect(r.status).toBe("failed");
    expect(r.sources[0]).toMatchObject({ status: "failed", attempts: 2 });
    expect(calls.filter((c) => c.endsWith("qatar.ics")).length).toBe(3);
    const rows = await db.query<{ status: string; title_en: string }>(`select status, title_en from events`);
    expect(rows).toEqual([{ status: "scheduled", title_en: "Winter Jazz Night" }]);
    expect((await db.query(`select 1 from admin_notifications where source = 'event_sync'`)).length).toBe(1);
  });

  it("flags events whose official link stops responding", async () => {
    const { f } = feed({
      "https://feeds.example/qatar.ics": () => new Response(ics([vevent("e1", "Winter Jazz Night", "20261218T190000")])),
      "https://www.katara.net/e/e1": () => new Response("", { status: 404 }),
    });
    await run(f);
    const [e] = await db.query<{ link_ok: boolean; needs_review_reason: string }>(`select link_ok, needs_review_reason from events`);
    expect(e.link_ok).toBe(false);
    expect(e.needs_review_reason).toMatch(/link/);
  });

  it("runs each scheduled slot once", async () => {
    const { f } = feed({ "https://feeds.example/qatar.ics": () => new Response(ics([])) });
    const a = await runEventSync(db, { trigger: "cron", fetchImpl: f, env: {}, retry: RETRY, now: NOW });
    const b = await runEventSync(db, { trigger: "cron", fetchImpl: f, env: {}, retry: RETRY, now: new Date(NOW.getTime() + 600000) });
    expect(a.status).not.toBe("skipped");
    expect(b.status).toBe("skipped");
  });
});
