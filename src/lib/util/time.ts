/** Qatar uses Asia/Qatar, a fixed UTC+03:00 offset with no daylight saving. */
export const QATAR_TZ = "Asia/Qatar";
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** Scheduled hotel sync hours in Qatar local time. */
export const HOTEL_SYNC_HOURS_QATAR = [0, 12] as const;

/** yyyy-mm-dd for a Date in Qatar time. */
export function qatarDate(d: Date = new Date()): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** Wall-clock parts of a Date in Qatar time. */
export function qatarParts(d: Date) {
  const q = new Date(d.getTime() + OFFSET_MS);
  return { y: q.getUTCFullYear(), m: q.getUTCMonth(), d: q.getUTCDate(), h: q.getUTCHours(), min: q.getUTCMinutes(), dow: q.getUTCDay() };
}

/** Build a UTC Date from Qatar wall-clock values. */
export function fromQatar(y: number, m: number, d: number, h = 0, min = 0): Date {
  return new Date(Date.UTC(y, m, d, h, min) - OFFSET_MS);
}

/** Next scheduled hotel sync times (00:00 and 12:00 Qatar) after `now`. */
export function nextHotelSyncTimes(now: Date = new Date(), count = 2): Date[] {
  const p = qatarParts(now);
  const out: Date[] = [];
  for (let dayAdd = 0; out.length < count && dayAdd < 3; dayAdd++) {
    for (const h of HOTEL_SYNC_HOURS_QATAR) {
      const t = fromQatar(p.y, p.m, p.d + dayAdd, h);
      if (t.getTime() > now.getTime() && out.length < count) out.push(t);
    }
  }
  return out;
}

/**
 * The scheduled slot a cron invocation belongs to, e.g. "2026-12-15T00:00+03:00".
 * Invocations up to 90 minutes after the slot (Vercel Hobby crons can fire up to 59 min late)
 * map to the same slot, so a run triggered by both pg_cron and Vercel only executes once.
 */
export function hotelSyncSlot(now: Date = new Date(), toleranceMin = 90): string | null {
  const p = qatarParts(now);
  const candidates = [fromQatar(p.y, p.m, p.d, 12), fromQatar(p.y, p.m, p.d, 0), fromQatar(p.y, p.m, p.d - 1, 12)];
  for (const c of candidates) {
    const diff = (now.getTime() - c.getTime()) / 60000;
    if (diff >= -10 && diff <= toleranceMin) {
      return `${qatarDate(c)}T${String(qatarParts(c).h).padStart(2, "0")}:00+03:00`;
    }
  }
  return null;
}

/** Daily event sync slot (one per Qatar calendar day). */
export function eventSyncSlot(now: Date = new Date()): string {
  return `${qatarDate(now)}-events`;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
}

/** Default stay: the coming Thursday → Saturday (Qatar weekend is Friday–Saturday). */
export function defaultStay(now: Date = new Date()): { checkIn: string; checkOut: string } {
  const today = qatarDate(now);
  const dow = qatarParts(now).dow; // 0 Sun … 4 Thu
  let add = (4 - dow + 7) % 7;
  if (add === 0 && qatarParts(now).h >= 18) add = 7;
  const checkIn = addDays(today, add || 0);
  return { checkIn, checkOut: addDays(checkIn, 2) };
}

export function isIsoDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function hoursSince(d: Date | string | null | undefined, now: Date = new Date()): number | null {
  if (!d) return null;
  const t = typeof d === "string" ? Date.parse(d) : d.getTime();
  return (now.getTime() - t) / 3600000;
}
