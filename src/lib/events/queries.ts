import "server-only";
import { getDb } from "@/lib/db";
import { addDays, fromQatar, isIsoDate, qatarDate, qatarParts } from "@/lib/util/time";
import { EVENT_GROUPS } from "@/lib/content/events";

export interface EventRow {
  id: string; slug: string; title_en: string; title_ar: string; description_en: string; description_ar: string; category_code: string; group_code: string;
  category_en: string; category_ar: string; venue_slug: string | null; venue_en: string | null; venue_ar: string | null; venue_text: string | null; area: string | null;
  lat: number | null; lng: number | null; start_at: string; end_at: string | null; all_day: boolean; timing_text: string | null; price_min: number | null; price_max: number | null;
  currency: string | null; is_free: boolean | null; ticket_url: string | null; official_url: string | null; image_url: string | null; family_friendly: boolean | null;
  indoor: boolean | null; status: string; verification: string; is_demo: boolean; is_sponsored: boolean; source_name: string | null; source_website: string | null;
  last_checked_at: string | null; last_verified_at: string | null; review_status: string;
}

export const WHEN = ["upcoming", "today", "tomorrow", "weekend", "week", "month", "custom"] as const;
export type When = (typeof WHEN)[number];

export interface EventFilters {
  when: When; from?: string; to?: string; group?: string; category?: string; area?: string; price?: "free" | "paid"; family: boolean; setting?: "indoor" | "outdoor"; view: "list" | "calendar"; month?: string;
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseEventFilters(sp: SP): EventFilters {
  const when = one(sp.when) as When;
  const price = one(sp.price);
  const setting = one(sp.setting);
  const group = one(sp.group);
  const month = one(sp.month);
  return {
    when: WHEN.includes(when) ? when : "upcoming",
    from: isIsoDate(one(sp.from)) ? one(sp.from) : undefined,
    to: isIsoDate(one(sp.to)) ? one(sp.to) : undefined,
    group: group && (EVENT_GROUPS as readonly string[]).includes(group) ? group : undefined,
    category: /^[a-z-]+$/.test(one(sp.category) ?? "") ? one(sp.category) : undefined,
    area: /^[a-z-]+$/.test(one(sp.area) ?? "") ? one(sp.area) : undefined,
    price: price === "free" || price === "paid" ? price : undefined,
    family: one(sp.family) === "1",
    setting: setting === "indoor" || setting === "outdoor" ? setting : undefined,
    view: one(sp.view) === "calendar" ? "calendar" : "list",
    month: month && /^\d{4}-\d{2}$/.test(month) ? month : undefined,
  };
}

/** Date window [start, end) in UTC for the "when" filter, using Qatar calendar days. Qatar weekend = Friday & Saturday. */
export function whenRange(f: Pick<EventFilters, "when" | "from" | "to">, now = new Date()): { start: Date; end: Date | null } {
  const p = qatarParts(now);
  const day = (add: number) => fromQatar(p.y, p.m, p.d + add);
  switch (f.when) {
    case "today": return { start: now, end: day(1) };
    case "tomorrow": return { start: day(1), end: day(2) };
    case "weekend": {
      // Qatar's weekend is Friday and Saturday.
      if (p.dow === 5) return { start: now, end: day(2) };
      if (p.dow === 6) return { start: now, end: day(1) };
      const toFri = (5 - p.dow + 7) % 7;
      return { start: day(toFri), end: day(toFri + 2) };
    }
    case "week": return { start: now, end: day(7) };
    case "month": return { start: now, end: fromQatar(p.y, p.m + 1, 1) };
    case "custom": {
      const s = f.from ? new Date(`${f.from}T00:00:00+03:00`) : now;
      const e = f.to ? new Date(`${addDays(f.to, 1)}T00:00:00+03:00`) : null;
      return { start: s, end: e };
    }
    default: return { start: now, end: null };
  }
}

const SELECT = `select e.id, e.slug, e.title_en, e.title_ar, e.description_en, e.description_ar, e.category_code, c.group_code, c.name_en as category_en, c.name_ar as category_ar,
  v.slug as venue_slug, v.name_en as venue_en, v.name_ar as venue_ar, e.venue_text, coalesce(e.area, v.area) as area, v.lat, v.lng, e.start_at, e.end_at, e.all_day, e.timing_text,
  e.price_min, e.price_max, e.currency, e.is_free, e.ticket_url, e.official_url, e.image_url, e.family_friendly, coalesce(e.indoor, v.indoor) as indoor, e.status, e.verification,
  e.is_demo, e.is_sponsored, s.name as source_name, s.website as source_website, e.last_checked_at, e.last_verified_at, e.review_status
  from events e join event_categories c on c.code = e.category_code left join event_venues v on v.id = e.venue_id left join event_sources s on s.id = e.source_id`;

function iso(r: EventRow): EventRow {
  const t = (v: unknown) => (v instanceof Date ? v.toISOString() : (v as string | null));
  return { ...r, start_at: t(r.start_at)!, end_at: t(r.end_at), last_checked_at: t(r.last_checked_at), last_verified_at: t(r.last_verified_at) };
}

/** Public listings: approved only. Cancelled/postponed stay visible with their status; completed are hidden from upcoming. */
export async function listEvents(f: EventFilters, now = new Date(), limit = 200): Promise<EventRow[]> {
  const db = await getDb();
  const where: string[] = [`e.review_status = 'approved'`, `e.status <> 'completed'`];
  const params: unknown[] = [];
  const add = (sql: string, v: unknown) => {
    params.push(v);
    where.push(sql.replace("?", `$${params.length}`));
  };
  let start: Date;
  let end: Date | null;
  if (f.view === "calendar" && f.month) {
    const [y, m] = f.month.split("-").map(Number);
    start = fromQatar(y, m - 1, 1);
    end = fromQatar(y, m, 1);
    where.splice(1, 1); // show completed events in calendar history
  } else {
    ({ start, end } = whenRange(f, now));
  }
  add(`coalesce(e.end_at, e.start_at) >= ?`, start.toISOString());
  if (end) add(`e.start_at < ?`, end.toISOString());
  if (f.group) add(`c.group_code = ?`, f.group);
  if (f.category) add(`e.category_code = ?`, f.category);
  if (f.area) add(`coalesce(e.area, v.area) = ?`, f.area);
  if (f.price === "free") where.push(`e.is_free = true`);
  if (f.price === "paid") where.push(`(e.is_free = false or e.price_min > 0)`);
  if (f.family) where.push(`e.family_friendly = true`);
  if (f.setting === "indoor") where.push(`coalesce(e.indoor, v.indoor) = true`);
  if (f.setting === "outdoor") where.push(`coalesce(e.indoor, v.indoor) = false`);
  params.push(limit);
  const rows = await db.query<EventRow>(`${SELECT} where ${where.join(" and ")} order by e.is_sponsored desc, e.start_at limit $${params.length}`, params);
  return rows.map(iso);
}

export async function getEvent(slug: string) {
  const db = await getDb();
  const rows = await db.query<EventRow>(`${SELECT} where e.slug = $1 and e.review_status = 'approved'`, [slug]);
  return rows[0] ? iso(rows[0]) : null;
}

export async function eventsNear(lat: number, lng: number, from: string, to: string, limit = 6) {
  const db = await getDb();
  const rows = await db.query<EventRow>(
    `${SELECT} where e.review_status = 'approved' and e.status in ('scheduled','postponed') and e.start_at < $2 and coalesce(e.end_at, e.start_at) >= $1
       and v.lat is not null and abs(v.lat - $3) < 0.12 and abs(v.lng - $4) < 0.12 order by e.start_at limit $5`,
    [new Date(`${from}T00:00:00+03:00`).toISOString(), new Date(`${to}T23:59:00+03:00`).toISOString(), lat, lng, limit],
  );
  return rows.map(iso);
}

export async function eventCategories() {
  const db = await getDb();
  return db.query<{ code: string; group_code: string; name_en: string; name_ar: string }>(`select code, group_code, name_en, name_ar from event_categories order by group_code, name_en`);
}

export async function venues() {
  const db = await getDb();
  return db.query<{ id: string; slug: string; name_en: string; name_ar: string; area: string; lat: number; lng: number; website: string | null }>(`select id, slug, name_en, name_ar, area, lat, lng, website from event_venues order by name_en`);
}

/** Hotel check-in/out dates for an event (night before start → day after end, Qatar dates). */
export function eventStayDates(e: Pick<EventRow, "start_at" | "end_at">) {
  const startDay = qatarDate(new Date(e.start_at));
  const endDay = qatarDate(new Date(e.end_at ?? e.start_at));
  const today = qatarDate();
  const checkIn = startDay < today ? today : startDay;
  let checkOut = addDays(endDay, 1);
  if (checkOut <= checkIn) checkOut = addDays(checkIn, 1);
  if (Date.parse(checkOut) - Date.parse(checkIn) > 7 * 86400000) checkOut = addDays(checkIn, 2);
  return { checkIn, checkOut };
}
