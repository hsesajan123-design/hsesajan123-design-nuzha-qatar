/**
 * Event synchronisation engine – runs at least daily (see vercel.json / supabase/cron.sql).
 * Imports from authorised feeds (ICS / RSS / JSON), detects new events, date/time/venue/price changes,
 * cancellations and postponements, completes past events (keeping history), prevents duplicates,
 * verifies official links and flags uncertain details for manual review. It never invents data:
 * if a source fails, existing records are kept and only marked as not re-checked.
 */
import type { Db } from "@/lib/db";
import { guessCategory, parseIcs, parseJsonFeed, parseRss, type NormalizedEvent, type ParseResult } from "@/lib/events/parse";
import { slugify } from "@/lib/util/format";
import { eventSyncSlot, hoursSince, qatarDate } from "@/lib/util/time";
import { DEFAULT_RETRY, errMsg, logJob, normaliseName, notifyAdmin, withRetry, type RetryPolicy } from "./common";
import { ProviderError } from "@/lib/providers/types";
import { createHash } from "node:crypto";

interface SourceRow {
  id: string; slug: string; name: string; kind: "ics" | "rss" | "json" | "manual"; url: string | null; trusted: boolean; auto_approve: boolean;
  enabled: boolean; refresh_hours: number; last_checked_at: string | null;
}

export interface EventSyncOptions {
  trigger: "cron" | "manual" | "retry";
  initiatedBy?: string;
  sourceIds?: string[];
  now?: Date;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  retry?: RetryPolicy;
  /** Ignore refresh_hours and check every enabled source. */
  force?: boolean;
  checkLinks?: boolean;
}

export interface SourceResult {
  sourceId: string; slug: string; status: "success" | "failed" | "skipped"; attempts: number; seen: number; created: number; updated: number; error?: string;
}

export async function runEventSync(db: Db, opts: EventSyncOptions) {
  const now = opts.now ?? new Date();
  const f = opts.fetchImpl ?? fetch;
  const env = opts.env ?? process.env;
  const slot = opts.trigger === "cron" ? `${eventSyncSlot(now)}-${String(Math.floor(new Date(now.getTime() + 3 * 3600000).getUTCHours() / 6))}` : null;
  if (slot) {
    const dup = await db.query(`select 1 from event_sync_runs where trigger = 'cron' and slot = $1`, [slot]);
    if (dup.length) return { runId: null, status: "skipped" as const, reason: `Slot ${slot} already ran`, sources: [] as SourceResult[] };
  }
  const runRows = await db.query<{ id: string }>(`insert into event_sync_runs (trigger, slot, initiated_by, started_at) values ($1,$2,$3,$4) returning id`, [opts.trigger, slot, opts.initiatedBy ?? opts.trigger, now.toISOString()]);
  const runId = runRows[0].id;
  const counters = { seen: 0, created: 0, updated: 0, cancelled: 0, postponed: 0, completed: 0, flagged: 0, failures: 0 };
  const validCats = new Set((await db.query<{ code: string }>(`select code from event_categories`)).map((r) => r.code));
  const sources = await db.query<SourceRow>(`select id, slug, name, kind, url, trusted, auto_approve, enabled, refresh_hours, last_checked_at from event_sources order by priority`);
  const results: SourceResult[] = [];

  for (const s of sources) {
    if (opts.sourceIds && !opts.sourceIds.includes(s.id)) continue;
    const r: SourceResult = { sourceId: s.id, slug: s.slug, status: "success", attempts: 0, seen: 0, created: 0, updated: 0 };
    const started = new Date();
    if (!s.enabled || s.kind === "manual" || !s.url) {
      r.status = "skipped";
      r.error = !s.enabled ? "Disabled" : "Manual source – maintained in the admin dashboard";
    } else if (!opts.force && s.last_checked_at && (hoursSince(s.last_checked_at, now) ?? 99) < s.refresh_hours - 0.5) {
      r.status = "skipped";
      r.error = `Not due (refresh every ${s.refresh_hours}h)`;
    } else {
      try {
        const { value: text, attempts } = await withRetry(async () => {
          const res = await f(s.url!, { headers: { "User-Agent": "NUZHA-Qatar-EventSync/1.0", Accept: "text/calendar, application/rss+xml, application/json, */*" } });
          if (!res.ok) throw new ProviderError(`HTTP ${res.status}`, res.status >= 500 || res.status === 429, res.status);
          return res.text();
        }, opts.retry ?? DEFAULT_RETRY);
        r.attempts = attempts;
        const parsed: ParseResult = s.kind === "ics" ? parseIcs(text) : s.kind === "rss" ? parseRss(text) : parseJsonFeed(text);
        for (const sk of parsed.skipped) {
          await logJob(db, "event_sync", runId, "warn", `Not imported from ${s.name}: "${sk.title}" – ${sk.reason}`, { source: s.slug, id: sk.id });
          counters.flagged++;
        }
        for (const ev of parsed.events) {
          r.seen++;
          const out = await upsertEvent(db, s, ev, validCats, now);
          if (out.created) r.created++;
          if (out.updated) r.updated++;
          if (out.cancelled) counters.cancelled++;
          if (out.postponed) counters.postponed++;
          if (out.flagged) counters.flagged++;
        }
        // Upcoming events from this source that disappeared from the feed: flag, never auto-delete.
        const missing = await db.query<{ id: string }>(
          `update events set needs_review_reason = 'No longer listed by the source – check for cancellation', review_status = case when review_status = 'approved' then 'approved' else review_status end, updated_at = now()
           where source_id = $1 and start_at > $2 and status in ('scheduled','postponed') and (last_seen_in_source_at is null or last_seen_in_source_at < $3)
             and needs_review_reason is distinct from 'No longer listed by the source – check for cancellation' returning id`,
          [s.id, now.toISOString(), started.toISOString()],
        );
        counters.flagged += missing.length;
        await db.query(`update event_sources set last_checked_at = $2, last_success_at = $2, last_error = null, updated_at = now() where id = $1`, [s.id, now.toISOString()]);
      } catch (e) {
        r.status = "failed";
        r.error = errMsg(e);
        r.attempts = (e as { attempts?: number }).attempts ?? r.attempts;
        counters.failures++;
        await db.query(`update event_sources set last_checked_at = $2, last_error = $3, updated_at = now() where id = $1`, [s.id, now.toISOString(), r.error]);
        await logJob(db, "event_sync", runId, "error", `${s.name} failed: ${r.error}`, { source: s.slug });
        await notifyAdmin(db, { severity: "error", source: "event_sync", title: `Event source failed: ${s.name}`, body: `${r.error}\nExisting events were kept unchanged.` }, env, f);
      }
    }
    counters.seen += r.seen;
    counters.created += r.created;
    counters.updated += r.updated;
    await db.query(
      `insert into event_sync_source_results (run_id, source_id, status, attempts, events_seen, events_created, events_updated, error, started_at, finished_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,now())`,
      [runId, s.id, r.status, r.attempts, r.seen, r.created, r.updated, r.error ?? null, started.toISOString()],
    );
    results.push(r);
  }

  // Completed events stay in the database as history but leave upcoming listings.
  const done = await db.query<{ id: string }>(
    `update events set status = 'completed', updated_at = now() where status in ('scheduled','postponed') and coalesce(end_at, start_at + interval '1 day') < $1 returning id`,
    [now.toISOString()],
  );
  counters.completed = done.length;

  if (opts.checkLinks !== false) counters.flagged += await verifyEventLinks(db, now, f);

  const ran = results.filter((r) => r.status !== "skipped");
  const status = counters.failures === 0 ? "success" : counters.failures === ran.length ? "failed" : "partial";
  await db.query(
    `update event_sync_runs set status = $2, finished_at = now(), events_seen = $3, events_created = $4, events_updated = $5, events_cancelled = $6,
       events_postponed = $7, events_completed = $8, flagged_for_review = $9, failures = $10, summary = $11::jsonb where id = $1`,
    [runId, status, counters.seen, counters.created, counters.updated, counters.cancelled, counters.postponed, counters.completed, counters.flagged, counters.failures, JSON.stringify({ sources: results })],
  );
  await logJob(db, "event_sync", runId, counters.failures ? "warn" : "info", `Event sync finished: ${status}`, counters);
  return { runId, status, sources: results, counters };
}

function hashEvent(ev: NormalizedEvent) {
  return createHash("sha1").update(JSON.stringify([ev.title, ev.start.toISOString(), ev.end?.toISOString(), ev.venueText, ev.status, ev.priceMin, ev.priceMax, ev.ticketUrl, ev.url])).digest("hex");
}

export async function upsertEvent(db: Db, s: SourceRow, ev: NormalizedEvent, validCats: Set<string>, now: Date) {
  const out = { created: false, updated: false, cancelled: false, postponed: false, flagged: false };
  const hash = hashEvent(ev);
  const existing = (await db.query<{ id: string; start_at: string; end_at: string | null; status: string; content_hash: string | null; venue_text: string | null }>(
    `select id, start_at, end_at, status, content_hash, venue_text from events where source_id = $1 and source_external_id = $2`, [s.id, ev.externalId],
  ))[0];
  const verifiedAt = s.trusted ? now.toISOString() : null;

  if (!existing) {
    // Cross-source duplicate: same normalised title on the same Qatar date.
    const day = qatarDate(ev.start);
    const dupes = await db.query<{ id: string; title_en: string }>(
      `select id, title_en from events where to_char(start_at at time zone 'Asia/Qatar', 'YYYY-MM-DD') = $1`, [day],
    );
    const dupe = dupes.find((d) => normaliseName(d.title_en) === normaliseName(ev.title));
    if (dupe) {
      await db.query(`update events set last_checked_at = $2 where id = $1`, [dupe.id, now.toISOString()]);
      await logJob(db, "event_sync", null, "info", `Skipped duplicate "${ev.title}" from ${s.name} (already listed)`, { eventId: dupe.id });
      return out;
    }
    const venue = ev.venueText ? await matchVenue(db, ev.venueText) : null;
    let slug = slugify(`${ev.title}-${day}`) || `event-${hash.slice(0, 8)}`;
    if ((await db.query(`select 1 from events where slug = $1`, [slug])).length) slug = `${slug}-${hash.slice(0, 6)}`;
    const approve = s.trusted && s.auto_approve;
    const reasons: string[] = [];
    if (!venue) reasons.push("Venue not matched to a known venue");
    if (ev.isFree === undefined && ev.priceMin === undefined) reasons.push("Ticket price not stated by source");
    await db.query(
      `insert into events (slug, source_id, source_external_id, title_en, title_ar, description_en, category_code, venue_id, venue_text, area, start_at, end_at, all_day,
         price_min, price_max, is_free, ticket_url, official_url, image_url, status, review_status, verification, needs_review_reason, content_hash,
         last_seen_in_source_at, last_checked_at, last_verified_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$25,$26)`,
      [slug, s.id, ev.externalId, ev.title, ev.titleAr ?? "", ev.description ?? "", guessCategory(`${ev.category ?? ""} ${ev.title}`.trim(), validCats),
        venue?.id ?? null, ev.venueText ?? null, venue?.area ?? null, ev.start.toISOString(), ev.end?.toISOString() ?? null, ev.allDay,
        ev.priceMin ?? null, ev.priceMax ?? null, ev.isFree ?? null, ev.ticketUrl ?? null, ev.url ?? null, ev.image ?? null, ev.status ?? "scheduled",
        approve ? "approved" : "pending", s.trusted ? "verified" : "unverified", reasons.length ? reasons.join("; ") : null, hash, now.toISOString(), verifiedAt],
    );
    out.created = true;
    out.flagged = !approve || reasons.length > 0;
    return out;
  }

  const reasons: string[] = [];
  let status = existing.status === "completed" ? "completed" : existing.status;
  const oldStart = new Date(existing.start_at);
  if (ev.status === "cancelled" && existing.status !== "cancelled") {
    status = "cancelled";
    out.cancelled = true;
    reasons.push("Source marked the event as cancelled");
  } else if (ev.status === "postponed" || ev.start.getTime() > oldStart.getTime() + 3600000) {
    if (existing.status !== "postponed") {
      status = "postponed";
      out.postponed = true;
      reasons.push(`Date changed from ${oldStart.toISOString()} to ${ev.start.toISOString()}`);
    }
  } else if (ev.start.getTime() !== oldStart.getTime()) {
    reasons.push(`Start time changed from ${oldStart.toISOString()} to ${ev.start.toISOString()}`);
  }
  if (existing.venue_text && ev.venueText && existing.venue_text !== ev.venueText) reasons.push(`Venue changed from "${existing.venue_text}" to "${ev.venueText}"`);
  const changed = existing.content_hash !== hash;
  await db.query(
    `update events set title_en = $2, description_en = case when $3 = '' then description_en else $3 end, start_at = $4, end_at = coalesce($5, end_at),
       venue_text = coalesce($6, venue_text), price_min = coalesce($7, price_min), price_max = coalesce($8, price_max), is_free = coalesce($9, is_free),
       ticket_url = coalesce($10, ticket_url), official_url = coalesce($11, official_url), status = $12, content_hash = $13,
       needs_review_reason = case when $14::text is null then needs_review_reason else $14 end,
       last_seen_in_source_at = $15, last_checked_at = $15, last_verified_at = coalesce($16, last_verified_at), updated_at = case when $17 then now() else updated_at end
     where id = $1`,
    [existing.id, ev.title, ev.description ?? "", ev.start.toISOString(), ev.end?.toISOString() ?? null, ev.venueText ?? null, ev.priceMin ?? null, ev.priceMax ?? null,
      ev.isFree ?? null, ev.ticketUrl ?? null, ev.url ?? null, status, hash, reasons.length ? reasons.join("; ") : null, now.toISOString(), verifiedAt, changed],
  );
  out.updated = changed;
  out.flagged = reasons.length > 0;
  return out;
}

async function matchVenue(db: Db, text: string) {
  const venues = await db.query<{ id: string; name_en: string; name_ar: string; area: string }>(`select id, name_en, name_ar, area from event_venues`);
  const t = text.toLowerCase();
  return venues.find((v) => t.includes(v.name_en.toLowerCase()) || (v.name_ar && text.includes(v.name_ar))) ?? null;
}

/** Check official/ticket links of upcoming approved events (max 25 per run, each at most daily). */
export async function verifyEventLinks(db: Db, now: Date, f: typeof fetch) {
  const rows = await db.query<{ id: string; ticket_url: string | null; official_url: string | null }>(
    `select id, ticket_url, official_url from events where review_status = 'approved' and status in ('scheduled','postponed') and start_at > $1
       and (ticket_url is not null or official_url is not null) and (link_checked_at is null or link_checked_at < $2) order by start_at limit 25`,
    [now.toISOString(), new Date(now.getTime() - 24 * 3600000).toISOString()],
  );
  let flagged = 0;
  for (const r of rows) {
    const url = r.ticket_url ?? r.official_url!;
    let ok = false;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 8000);
      let res = await f(url, { method: "HEAD", redirect: "follow", signal: ctrl.signal });
      if (res.status === 405 || res.status === 403) res = await f(url, { method: "GET", redirect: "follow", signal: ctrl.signal });
      clearTimeout(t);
      ok = res.status < 400;
    } catch {
      ok = false;
    }
    await db.query(
      `update events set link_ok = $2, link_checked_at = $3, needs_review_reason = case when $2 then needs_review_reason else 'Official/ticket link is not responding' end where id = $1`,
      [r.id, ok, now.toISOString()],
    );
    if (!ok) flagged++;
  }
  return flagged;
}
