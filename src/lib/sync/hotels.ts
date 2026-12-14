/**
 * Hotel synchronisation engine.
 * Scheduled at 00:00 and 12:00 Asia/Qatar (see vercel.json and supabase/cron.sql).
 *
 * Workflow per run:
 *  1. Start the job (one run per scheduled slot – duplicate triggers are skipped).
 *  2. Connect to each configured provider (failures are isolated per provider).
 *  3. Retrieve property records.
 *  4. Match existing hotels by provider identifier.
 *  5. Identify new properties (deduplicated across providers by name + location).
 *  6. Update hotel information without overwriting valid data with blanks.
 *  7. Refresh offers/availability for tracked date windows.
 *  8. Mark expired offers.
 *  9. Update booking URLs.
 * 10. Record results.  11. Log failures + notify admin.  12. Update last-success timestamps.
 */
import type { Db } from "@/lib/db";
import { AREAS } from "@/lib/content/areas";
import { PROVIDERS } from "@/lib/providers";
import type { StayQuery } from "@/lib/providers/links";
import type { HotelProviderAdapter, ProviderOffer, ProviderProperty } from "@/lib/providers/types";
import { distanceKm, slugify } from "@/lib/util/format";
import { hotelSyncSlot, hoursSince, nextHotelSyncTimes, qatarDate } from "@/lib/util/time";
import { DEFAULT_RETRY, errMsg, logJob, nonEmpty, normaliseName, notifyAdmin, withRetry, type RetryPolicy } from "./common";

export interface HotelSyncOptions {
  trigger: "cron" | "manual" | "retry";
  initiatedBy?: string;
  providerIds?: string[];
  now?: Date;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  retry?: RetryPolicy;
  adapters?: HotelProviderAdapter[];
  maxQueries?: number;
}

export interface ProviderRunResult {
  providerId: string;
  status: "success" | "failed" | "skipped" | "not_configured" | "rate_limited";
  attempts: number;
  hotelsSeen: number;
  hotelsUpdated: number;
  hotelsCreated: number;
  offersRefreshed: number;
  offersExpired: number;
  error?: string;
}

export interface HotelSyncSummary {
  runId: string | null;
  status: "success" | "partial" | "failed" | "skipped";
  reason?: string;
  slot?: string | null;
  providers: ProviderRunResult[];
  offersExpired: number;
}

const OFFER_TTL_HOURS = 13; // an offer verified at one slot stays "recent" until the next slot

export async function runHotelSync(db: Db, opts: HotelSyncOptions): Promise<HotelSyncSummary> {
  const now = opts.now ?? new Date();
  const env = opts.env ?? process.env;
  const f = opts.fetchImpl ?? fetch;
  const adapters = (opts.adapters ?? PROVIDERS).filter((a) => !opts.providerIds || opts.providerIds.includes(a.id));

  // ── 1. Start job ──
  let slot: string | null = null;
  if (opts.trigger === "cron") {
    slot = hotelSyncSlot(now) ?? `unscheduled-${now.toISOString().slice(0, 16)}`;
    const existing = await db.query<{ id: string }>(`select id from hotel_sync_runs where trigger = 'cron' and slot = $1`, [slot]);
    if (existing.length) return { runId: null, status: "skipped", reason: `Slot ${slot} already ran`, slot, providers: [], offersExpired: 0 };
  } else {
    // Manual runs never interrupt the schedule: they are refused while another manual run is active,
    // and scheduled runs always proceed independently.
    const active = await db.query<{ id: string }>(
      `select id from hotel_sync_runs where trigger <> 'cron' and status = 'running' and started_at > $1`,
      [new Date(now.getTime() - 30 * 60000).toISOString()],
    );
    if (active.length) return { runId: null, status: "skipped", reason: "A manual sync is already running", providers: [], offersExpired: 0 };
  }
  let runId: string;
  try {
    const rows = await db.query<{ id: string }>(
      `insert into hotel_sync_runs (trigger, slot, initiated_by, started_at) values ($1,$2,$3,$4) returning id`,
      [opts.trigger, slot, opts.initiatedBy ?? opts.trigger, now.toISOString()],
    );
    runId = rows[0].id;
  } catch {
    return { runId: null, status: "skipped", reason: `Slot ${slot} already started`, slot, providers: [], offersExpired: 0 };
  }
  await logJob(db, "hotel_sync", runId, "info", `Hotel sync started (${opts.trigger}${slot ? `, slot ${slot}` : ""})`);

  const providerRows = await db.query<{ id: string; enabled: boolean; last_success_at: string | null }>(`select id, enabled, last_success_at from hotel_providers`);
  const queries = await trackedQueries(db, now, opts.maxQueries ?? 12);
  const results: ProviderRunResult[] = [];

  // ── 2–11. Per provider, isolated ──
  for (const adapter of adapters) {
    const row = providerRows.find((r) => r.id === adapter.id);
    const res: ProviderRunResult = { providerId: adapter.id, status: "success", attempts: 0, hotelsSeen: 0, hotelsUpdated: 0, hotelsCreated: 0, offersRefreshed: 0, offersExpired: 0 };
    const startedAt = new Date();
    if (!row || !row.enabled) {
      res.status = "skipped";
      res.error = "Provider disabled by admin";
    } else if (!adapter.isConfigured(env)) {
      res.status = "not_configured";
      res.error = adapter.kind === "affiliate_link" ? "Link-only partner: no price API" : `Missing credentials: ${adapter.requiredEnv.join(", ")}`;
    } else if (opts.trigger === "cron" && row.last_success_at && (hoursSince(row.last_success_at, now) ?? 99) < adapter.minRefreshHours - 0.75) {
      res.status = "rate_limited";
      res.error = `Provider allows a refresh every ${adapter.minRefreshHours}h; last success ${row.last_success_at}`;
    } else {
      try {
        const ctx = { env, fetch: f, areas: AREAS.filter((a) => a.slug !== "doha").map((a) => a.slug) };
        const { value: props, attempts } = await withRetry(() => adapter.fetchProperties(ctx), opts.retry ?? DEFAULT_RETRY);
        res.attempts = attempts;
        res.hotelsSeen = props.length;
        for (const p of props) {
          const r = await upsertProperty(db, adapter, p, now);
          if (r === "created") res.hotelsCreated++;
          else if (r === "updated") res.hotelsUpdated++;
        }
        const refs = await db.query<{ external_id: string }>(`select external_id from hotel_provider_refs where provider_id = $1`, [adapter.id]);
        const ids = refs.map((r) => r.external_id);
        if (ids.length) {
          for (const q of queries) {
            const { value: offers, attempts: a2 } = await withRetry(() => adapter.fetchOffers(ctx, ids, q), opts.retry ?? DEFAULT_RETRY);
            res.attempts = Math.max(res.attempts, a2);
            const stored = await storeOffers(db, adapter, offers, q, now);
            res.offersRefreshed += stored.refreshed;
            res.offersExpired += stored.expired;
          }
        }
        await db.query(`update hotel_providers set last_attempt_at = $2, last_success_at = $2, last_error = null, api_status = 'active', updated_at = now() where id = $1`, [adapter.id, now.toISOString()]);
      } catch (e) {
        res.status = "failed";
        res.error = errMsg(e);
        res.attempts = (e as { attempts?: number }).attempts ?? res.attempts;
        // Retain hotel information, but stop presenting this provider's prices as verified.
        await db.query(
          `update hotel_offers set verify_status = 'failed', updated_at = now() where provider_id = any($1) and verify_status in ('verified','pending')`,
          [sellerIds(adapter)],
        );
        await db.query(`update hotel_providers set last_attempt_at = $2, last_error = $3, api_status = 'error', updated_at = now() where id = $1`, [adapter.id, now.toISOString(), res.error]);
        await logJob(db, "hotel_sync", runId, "error", `${adapter.name} failed after ${res.attempts} attempt(s): ${res.error}`, { provider: adapter.id });
        await notifyAdmin(db, { severity: "error", source: "hotel_sync", title: `Hotel sync failed for ${adapter.name}`, body: `${res.error}\nPrevious hotel information was kept; its prices are now marked unverified.` }, env, f);
      }
    }
    if (res.status === "not_configured" || res.status === "skipped") {
      await db.query(`update hotel_providers set api_status = case when kind = 'affiliate_link' then 'link_only' when enabled then 'not_configured' else 'disabled' end where id = $1`, [adapter.id]);
    }
    await db.query(
      `insert into hotel_sync_provider_results (run_id, provider_id, status, attempts, hotels_seen, hotels_updated, hotels_created, offers_refreshed, offers_expired, error, started_at, finished_at)
       select $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,now() where exists (select 1 from hotel_providers where id = $2)`,
      [runId, adapter.id, res.status, res.attempts, res.hotelsSeen, res.hotelsUpdated, res.hotelsCreated, res.offersRefreshed, res.offersExpired, res.error ?? null, startedAt.toISOString()],
    );
    results.push(res);
  }

  // ── 8. Expire past / lapsed offers globally ──
  const today = qatarDate(now);
  const expired = await db.query<{ id: string }>(
    `update hotel_offers set verify_status = 'expired', updated_at = now()
     where verify_status <> 'expired' and (check_in < $1 or (expires_at is not null and expires_at < $2)) returning id`,
    [today, now.toISOString()],
  );

  // ── 10/12. Record results ──
  const ran = results.filter((r) => r.status === "success" || r.status === "failed");
  const failed = results.filter((r) => r.status === "failed").length;
  const status: HotelSyncSummary["status"] = ran.length === 0 ? (failed ? "failed" : "success") : failed === 0 ? "success" : failed === ran.length ? "failed" : "partial";
  const totals = await db.query<{ n: number }>(`select count(*)::int as n from hotels where status = 'active'`);
  const next = nextHotelSyncTimes(now, 1)[0];
  await db.query(`update hotels set next_sync_at = $1`, [next.toISOString()]);
  await db.query(
    `update hotel_sync_runs set status = $2, finished_at = now(), hotels_total = $3, hotels_updated = $4, hotels_created = $5,
       offers_refreshed = $6, offers_expired = $7, failures = $8, summary = $9::jsonb where id = $1`,
    [runId, status, totals[0]?.n ?? 0, sum(results, "hotelsUpdated"), sum(results, "hotelsCreated"), sum(results, "offersRefreshed"),
      sum(results, "offersExpired") + expired.length, failed, JSON.stringify({ providers: results, queries: queries.length })],
  );
  await logJob(db, "hotel_sync", runId, failed ? "warn" : "info", `Hotel sync finished: ${status}`, { failed, queries: queries.length });
  return { runId, status, slot, providers: results, offersExpired: expired.length };
}

function sum(rs: ProviderRunResult[], k: keyof ProviderRunResult) {
  return rs.reduce((s, r) => s + (Number(r[k]) || 0), 0);
}

function sellerIds(adapter: HotelProviderAdapter) {
  if (adapter.id === "demo") return ["booking", "agoda", "expedia", "hotelscom", "tripcom"];
  if (adapter.id === "expedia") return ["expedia", "hotelscom"];
  return [adapter.id];
}

/** Date/occupancy windows to refresh: upcoming tracked searches (weekends, events, popular searches). */
export async function trackedQueries(db: Db, now: Date, limit: number): Promise<StayQuery[]> {
  const today = qatarDate(now);
  const rows = await db.query<{ check_in: string; check_out: string; adults: number; children: number; rooms: number }>(
    `select to_char(check_in,'YYYY-MM-DD') as check_in, to_char(check_out,'YYYY-MM-DD') as check_out, adults, children, rooms
     from tracked_searches where check_in >= $1 and (reason <> 'search' or last_requested_at > $2)
     order by case reason when 'weekend' then 0 when 'event' then 1 else 2 end, hits desc, check_in limit $3`,
    [today, new Date(now.getTime() - 14 * 86400000).toISOString(), limit],
  );
  return rows.map((r) => ({ checkIn: r.check_in, checkOut: r.check_out, adults: r.adults, children: r.children, rooms: r.rooms }));
}

type UpsertResult = "created" | "updated" | "unchanged";

/** Match by provider id → dedupe by name + location → create. Never overwrites with blanks. */
export async function upsertProperty(db: Db, adapter: HotelProviderAdapter, p: ProviderProperty, now: Date): Promise<UpsertResult> {
  let hotelId: string | undefined = (
    await db.query<{ hotel_id: string }>(`select hotel_id from hotel_provider_refs where provider_id = $1 and external_id = $2`, [adapter.id, p.externalId])
  )[0]?.hotel_id;
  let result: UpsertResult = "updated";

  if (!hotelId && p.name) {
    hotelId = await findDuplicate(db, p);
    if (hotelId) await logJob(db, "hotel_sync", null, "info", `Matched ${adapter.id}:${p.externalId} to existing hotel`, { hotelId, name: p.name });
  }
  if (!hotelId) {
    if (!p.name) return "unchanged"; // cannot create a hotel without a name
    const area = p.area ?? nearestArea(p.lat, p.lng);
    let slug = slugify(p.name) || `hotel-${p.externalId}`;
    const clash = await db.query(`select 1 from hotels where slug = $1`, [slug]);
    if (clash.length) slug = `${slug}-${adapter.id}-${p.externalId}`.slice(0, 100);
    const rows = await db.query<{ id: string }>(
      `insert into hotels (slug, name_en, area, is_demo, info_updated_at) values ($1,$2,$3,$4,$5) returning id`,
      [slug, p.name, area, adapter.kind === "demo", now.toISOString()],
    );
    hotelId = rows[0].id;
    result = "created";
  }
  await db.query(
    `insert into hotel_provider_refs (hotel_id, provider_id, external_id, provider_url, last_seen_at) values ($1,$2,$3,$4,$5)
     on conflict (provider_id, external_id) do update set hotel_id = excluded.hotel_id, provider_url = coalesce(excluded.provider_url, hotel_provider_refs.provider_url), last_seen_at = excluded.last_seen_at`,
    [hotelId, adapter.id, p.externalId, p.providerUrl ?? null, now.toISOString()],
  );

  const fields = nonEmpty({
    name_en: p.name,
    name_ar: p.nameAr,
    description_en: p.description,
    address_en: p.address,
    lat: p.lat,
    lng: p.lng,
    star_rating: p.stars,
    guest_rating: p.guestRating,
    review_count: p.reviewCount,
    phone: p.phone,
    email: p.email,
    website: p.website,
    check_in_from: p.checkInFrom,
    check_out_until: p.checkOutUntil,
    child_policy_en: p.childPolicy,
    extra_bed_policy_en: p.extraBedPolicy,
  });
  const keys = Object.keys(fields);
  const params: unknown[] = [hotelId, now.toISOString(), ...Object.values(fields)];
  let set = keys.map((k, i) => `${k} = $${i + 3}`).join(", ");
  if (p.images?.length) {
    params.push(JSON.stringify(p.images));
    set += `${set ? ", " : ""}images = $${params.length}::jsonb`;
  }
  await db.query(`update hotels set ${set ? set + ", " : ""}info_updated_at = $2, updated_at = now() where id = $1`, params);

  if (p.amenities?.length) {
    for (const a of p.amenities) {
      await db.query(`insert into hotel_amenities (hotel_id, amenity_code) select $1, $2 where exists (select 1 from amenities where code = $2) on conflict do nothing`, [hotelId, a]);
    }
  }
  for (const r of p.rooms ?? []) {
    await db.query(
      `insert into room_categories (hotel_id, code, name_en, description_en, max_occupancy, bed_type) values ($1,$2,$3,$4,$5,$6)
       on conflict (hotel_id, code) do update set name_en = excluded.name_en,
         description_en = case when excluded.description_en = '' then room_categories.description_en else excluded.description_en end,
         max_occupancy = coalesce(excluded.max_occupancy, room_categories.max_occupancy), bed_type = coalesce(excluded.bed_type, room_categories.bed_type)`,
      [hotelId, r.code, r.name, r.description ?? "", r.maxOccupancy ?? null, r.bedType ?? null],
    );
  }
  return result;
}

async function findDuplicate(db: Db, p: ProviderProperty): Promise<string | undefined> {
  const target = normaliseName(p.name ?? "");
  if (!target) return undefined;
  const candidates = await db.query<{ id: string; name_en: string; lat: number | null; lng: number | null }>(`select id, name_en, lat, lng from hotels`);
  for (const c of candidates) {
    if (normaliseName(c.name_en) !== target) continue;
    if (p.lat != null && p.lng != null && c.lat != null && c.lng != null) {
      if (distanceKm({ lat: p.lat, lng: p.lng }, { lat: c.lat, lng: c.lng }) <= 0.5) return c.id;
    } else {
      return c.id;
    }
  }
  return undefined;
}

function nearestArea(lat?: number, lng?: number) {
  if (lat == null || lng == null) return "doha";
  let best = AREAS[0];
  let bestD = Infinity;
  for (const a of AREAS) {
    if (a.slug === "doha") continue;
    const d = distanceKm({ lat, lng }, a);
    if (d < bestD) {
      best = a;
      bestD = d;
    }
  }
  return best.slug;
}

/** Store offers for one query; offers this provider no longer returns are marked expired. */
export async function storeOffers(db: Db, adapter: HotelProviderAdapter, offers: ProviderOffer[], q: StayQuery, now: Date) {
  const refs = await db.query<{ hotel_id: string; external_id: string }>(`select hotel_id, external_id from hotel_provider_refs where provider_id = $1`, [adapter.id]);
  const byExt = new Map(refs.map((r) => [r.external_id, r.hotel_id]));
  const nights = Math.max(1, Math.round((Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000));
  const dataStatus = adapter.kind === "demo" ? "demo" : "live";
  const expires = new Date(now.getTime() + OFFER_TTL_HOURS * 3600000).toISOString();
  let refreshed = 0;
  for (const o of offers) {
    const hotelId = byExt.get(o.externalId);
    if (!hotelId || !(o.totalPrice > 0) || !o.bookingUrl) continue;
    await db.query(
      `insert into hotel_offers (hotel_id, provider_id, room_code, room_name, check_in, check_out, adults, children, rooms, meal_plan, cancellation,
         cancellation_text, free_cancel_until, base_price, taxes_fees, total_price, price_per_night, currency, booking_url, promotion_text, availability,
         data_status, verify_status, last_verified_at, expires_at, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,'verified',$23,$24,$23)
       on conflict (hotel_id, provider_id, room_code, meal_plan, cancellation, check_in, check_out, adults, children, rooms) do update set
         room_name = excluded.room_name, cancellation_text = excluded.cancellation_text, free_cancel_until = excluded.free_cancel_until,
         base_price = excluded.base_price, taxes_fees = excluded.taxes_fees, total_price = excluded.total_price, price_per_night = excluded.price_per_night,
         currency = excluded.currency, booking_url = excluded.booking_url, promotion_text = excluded.promotion_text, availability = excluded.availability,
         data_status = excluded.data_status, verify_status = 'verified', last_verified_at = excluded.last_verified_at, expires_at = excluded.expires_at, updated_at = excluded.updated_at`,
      [hotelId, o.providerId ?? adapter.id, o.roomCode, o.roomName, q.checkIn, q.checkOut, q.adults, q.children, q.rooms, o.mealPlan, o.cancellation,
        o.cancellationText ?? null, o.freeCancelUntil ?? null, o.basePrice, o.taxesFees, o.totalPrice, Math.round((o.totalPrice / nights / q.rooms) * 100) / 100,
        o.currency, o.bookingUrl, o.promotion ?? null, o.availability, dataStatus, now.toISOString(), o.expiresAt ?? expires],
    );
    refreshed++;
  }
  const hotelIds = [...new Set(refs.map((r) => r.hotel_id))];
  const gone = hotelIds.length
    ? await db.query<{ id: string }>(
        `update hotel_offers set verify_status = 'expired', availability = 'unknown', updated_at = now()
         where provider_id = any($1) and hotel_id = any($2) and check_in = $3 and check_out = $4 and adults = $5 and children = $6 and rooms = $7
           and updated_at < $8 and verify_status <> 'expired' returning id`,
        [sellerIds(adapter), hotelIds, q.checkIn, q.checkOut, q.adults, q.children, q.rooms, now.toISOString()],
      )
    : [];
  if (refreshed) {
    await db.query(`update hotels set info_updated_at = coalesce(info_updated_at, $2) where id = any($1)`, [hotelIds, now.toISOString()]);
  }
  return { refreshed, expired: gone.length };
}

/**
 * On-demand price check for a visitor's search (dates/guests not covered by the schedule).
 * Registers the window so the 12-hourly sync keeps it fresh afterwards.
 */
export async function ensureOffersForQuery(db: Db, q: StayQuery, opts: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; now?: Date } = {}) {
  const env = opts.env ?? process.env;
  const now = opts.now ?? new Date();
  await db.query(
    `insert into tracked_searches (check_in, check_out, adults, children, rooms, reason, hits, last_requested_at) values ($1,$2,$3,$4,$5,'search',1,$6)
     on conflict (check_in, check_out, adults, children, rooms) do update set hits = tracked_searches.hits + 1, last_requested_at = excluded.last_requested_at`,
    [q.checkIn, q.checkOut, q.adults, q.children, q.rooms, now.toISOString()],
  );
  const existing = await db.query<{ n: number }>(
    `select count(*)::int as n from hotel_offers where check_in = $1 and check_out = $2 and adults = $3 and children = $4 and rooms = $5 and verify_status = 'verified' and last_verified_at > $6`,
    [q.checkIn, q.checkOut, q.adults, q.children, q.rooms, new Date(now.getTime() - OFFER_TTL_HOURS * 3600000).toISOString()],
  );
  if ((existing[0]?.n ?? 0) > 0) return;
  const enabled = await db.query<{ id: string }>(`select id from hotel_providers where enabled`);
  const enabledIds = new Set(enabled.map((r) => r.id));
  for (const adapter of PROVIDERS) {
    if (!enabledIds.has(adapter.id) || !adapter.isConfigured(env)) continue;
    try {
      const refs = await db.query<{ external_id: string }>(`select external_id from hotel_provider_refs where provider_id = $1`, [adapter.id]);
      if (!refs.length) continue;
      const ctx = { env, fetch: opts.fetchImpl ?? fetch, areas: [] };
      const offers = await Promise.race([
        adapter.fetchOffers(ctx, refs.map((r) => r.external_id), q),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000)),
      ]);
      await storeOffers(db, adapter, offers, q, now);
    } catch (e) {
      await logJob(db, "price_check", null, "warn", `On-demand price check failed for ${adapter.id}: ${errMsg(e)}`);
    }
  }
}
