/** Parsers for authorised event feeds: iCalendar (ICS), RSS (with the RSS event module) and JSON. */

export interface NormalizedEvent {
  externalId: string;
  title: string;
  titleAr?: string;
  description?: string;
  start: Date;
  end?: Date;
  allDay: boolean;
  venueText?: string;
  url?: string;
  ticketUrl?: string;
  status?: "scheduled" | "cancelled" | "postponed";
  category?: string;
  priceMin?: number;
  priceMax?: number;
  isFree?: boolean;
  image?: string;
}

export interface ParseResult {
  events: NormalizedEvent[];
  /** Items that could not be imported (e.g. announcements without dates) – logged for manual review. */
  skipped: { id: string; title: string; reason: string }[];
}

const QATAR_OFFSET = "+03:00";

function parseIcsDate(value: string, params: string): { date: Date; allDay: boolean } | null {
  const v = value.trim();
  if (/VALUE=DATE(?!-)/.test(params) || /^\d{8}$/.test(v)) {
    const d = new Date(`${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T00:00:00${QATAR_OFFSET}`);
    return Number.isNaN(d.getTime()) ? null : { date: d, allDay: true };
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] ?? "00"}`;
  // Times with TZID or floating times are treated as Qatar local time unless explicitly UTC.
  const tz = m[7] ? "Z" : /TZID=(?!Asia\/Qatar|Asia\/Riyadh|Asia\/Bahrain|Asia\/Kuwait)/i.test(params) ? null : QATAR_OFFSET;
  if (tz === null) return null; // unknown foreign timezone – do not guess
  const d = new Date(iso + tz);
  return Number.isNaN(d.getTime()) ? null : { date: d, allDay: false };
}

function unescapeIcs(s: string) {
  return s.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
}

export function parseIcs(text: string): ParseResult {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const events: NormalizedEvent[] = [];
  const skipped: ParseResult["skipped"] = [];
  let cur: Record<string, { value: string; params: string }> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") cur = {};
    else if (line === "END:VEVENT" && cur) {
      const uid = cur.UID?.value ?? `${cur.SUMMARY?.value}-${cur.DTSTART?.value}`;
      const title = unescapeIcs(cur.SUMMARY?.value ?? "");
      const start = cur.DTSTART ? parseIcsDate(cur.DTSTART.value, cur.DTSTART.params) : null;
      if (!title || !start) {
        skipped.push({ id: uid, title: title || "(untitled)", reason: !start ? "Missing or unsupported start date/timezone" : "Missing title" });
      } else {
        const end = cur.DTEND ? parseIcsDate(cur.DTEND.value, cur.DTEND.params) : null;
        const statusRaw = (cur.STATUS?.value ?? "").toUpperCase();
        const desc = cur.DESCRIPTION ? unescapeIcs(cur.DESCRIPTION.value) : undefined;
        events.push({
          externalId: uid,
          title,
          description: desc,
          start: start.date,
          // ICS all-day DTEND is exclusive; store the inclusive end of the last day.
          end: end ? (start.allDay ? new Date(end.date.getTime() - 60000) : end.date) : undefined,
          allDay: start.allDay,
          venueText: cur.LOCATION ? unescapeIcs(cur.LOCATION.value) : undefined,
          url: cur.URL?.value.trim(),
          status: statusRaw === "CANCELLED" || /\bcancel(l)?ed\b/i.test(title) ? "cancelled" : /\bpostponed\b/i.test(title + " " + (desc ?? "")) ? "postponed" : "scheduled",
          category: cur.CATEGORIES ? unescapeIcs(cur.CATEGORIES.value).split(",")[0] : undefined,
        });
      }
      cur = null;
    } else if (cur) {
      const idx = line.indexOf(":");
      if (idx < 0) continue;
      const head = line.slice(0, idx);
      const [name, ...params] = head.split(";");
      cur[name.toUpperCase()] = { value: line.slice(idx + 1), params: params.join(";") };
    }
  }
  return { events, skipped };
}

function tag(xml: string, name: string): string | undefined {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  if (!m) return undefined;
  return m[1].replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
}

/** RSS 2.0 items. Event dates are only taken from the RSS event module (ev:startdate / ev:enddate). */
export function parseRss(xml: string): ParseResult {
  const events: NormalizedEvent[] = [];
  const skipped: ParseResult["skipped"] = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const item = m[0];
    const title = tag(item, "title") ?? "";
    const id = tag(item, "guid") ?? tag(item, "link") ?? title;
    const startRaw = tag(item, "ev:startdate");
    const start = startRaw ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(startRaw) || startRaw.length === 10 ? (startRaw.length === 10 ? `${startRaw}T00:00:00${QATAR_OFFSET}` : startRaw) : startRaw + QATAR_OFFSET) : null;
    if (!title || !start || Number.isNaN(start.getTime())) {
      skipped.push({ id, title: title || "(untitled)", reason: "Announcement without event dates – needs manual review" });
      continue;
    }
    const endRaw = tag(item, "ev:enddate");
    const end = endRaw ? new Date(endRaw.length === 10 ? `${endRaw}T23:59:00${QATAR_OFFSET}` : /[zZ]|[+-]\d\d:?\d\d$/.test(endRaw) ? endRaw : endRaw + QATAR_OFFSET) : undefined;
    const description = tag(item, "description");
    events.push({
      externalId: id,
      title,
      description,
      start,
      end: end && !Number.isNaN(end.getTime()) ? end : undefined,
      allDay: startRaw!.length === 10,
      venueText: tag(item, "ev:location"),
      url: tag(item, "link"),
      status: /\bcancel(l)?ed\b/i.test(title) ? "cancelled" : /\bpostponed\b/i.test(title) ? "postponed" : "scheduled",
      category: tag(item, "category"),
    });
  }
  return { events, skipped };
}

/**
 * JSON feed: an array (or {events: [...]}) of objects with
 * id, title, title_ar?, description?, start (ISO), end?, all_day?, venue?, url?, ticket_url?,
 * status? (scheduled|cancelled|postponed), category?, price_min?, price_max?, is_free?, image?
 */
export function parseJsonFeed(text: string): ParseResult {
  const raw = JSON.parse(text);
  const list: Record<string, unknown>[] = Array.isArray(raw) ? raw : Array.isArray(raw?.events) ? raw.events : [];
  const events: NormalizedEvent[] = [];
  const skipped: ParseResult["skipped"] = [];
  for (const r of list) {
    const id = String(r.id ?? r.uid ?? "");
    const title = String(r.title ?? r.name ?? "").trim();
    const startStr = String(r.start ?? r.start_date ?? "");
    const start = startStr ? new Date(startStr.length === 10 ? `${startStr}T00:00:00${QATAR_OFFSET}` : startStr) : null;
    if (!id || !title || !start || Number.isNaN(start.getTime())) {
      skipped.push({ id: id || title, title: title || "(untitled)", reason: "Missing id, title or valid start date" });
      continue;
    }
    const endStr = r.end ?? r.end_date;
    const end = endStr ? new Date(String(endStr).length === 10 ? `${endStr}T23:59:00${QATAR_OFFSET}` : String(endStr)) : undefined;
    const num = (v: unknown) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? undefined : Number(v));
    const st = String(r.status ?? "scheduled").toLowerCase();
    events.push({
      externalId: id,
      title,
      titleAr: r.title_ar ? String(r.title_ar) : undefined,
      description: r.description ? String(r.description) : undefined,
      start,
      end: end && !Number.isNaN(end.getTime()) ? end : undefined,
      allDay: Boolean(r.all_day) || startStr.length === 10,
      venueText: r.venue ? String(r.venue) : undefined,
      url: r.url ? String(r.url) : undefined,
      ticketUrl: r.ticket_url ? String(r.ticket_url) : undefined,
      status: st === "cancelled" || st === "canceled" ? "cancelled" : st === "postponed" ? "postponed" : "scheduled",
      category: r.category ? String(r.category) : undefined,
      priceMin: num(r.price_min),
      priceMax: num(r.price_max),
      isFree: typeof r.is_free === "boolean" ? r.is_free : undefined,
      image: r.image ? String(r.image) : undefined,
    });
  }
  return { events, skipped };
}

const CATEGORY_KEYWORDS: [RegExp, string][] = [
  [/national day|اليوم الوطني/i, "national-day"],
  [/stars league|qsl|دوري نجوم/i, "qsl"],
  [/football|soccer|كرة القدم/i, "football"],
  [/tennis|padel|squash/i, "tennis"],
  [/grand prix|motogp|formula|racing|motorsport|rally/i, "motorsport"],
  [/cricket/i, "cricket"],
  [/concert|orchestra|symphony|حفل/i, "concert"],
  [/comedy|stand-?up/i, "comedy"],
  [/theatre|theater|play|musical|مسرح/i, "theatre"],
  [/exhibition|expo|fair|معرض/i, "intl-exhibition"],
  [/conference|summit|forum|مؤتمر/i, "conference"],
  [/tech|ai |digital|web summit/i, "tech"],
  [/food|culinary|chef|taste|مطاعم|طعام/i, "food-festival"],
  [/art|gallery|museum|فن/i, "art-exhibition"],
  [/heritage|traditional|dhow|تراث/i, "heritage-festival"],
  [/ramadan|رمضان/i, "ramadan"],
  [/eid|عيد/i, "eid"],
  [/desert|safari|dune/i, "desert-safari"],
  [/camp/i, "camping"],
  [/boat|cruise|yacht/i, "boat-trip"],
  [/beach/i, "beach-activity"],
  [/shopping|sale|mall/i, "shopping"],
  [/festival|مهرجان/i, "festival"],
  [/family|kids|children|أطفال/i, "family-ent"],
  [/music|jazz|dj/i, "live-music"],
];

export function guessCategory(text: string, valid: Set<string>): string {
  if (valid.has(text)) return text;
  for (const [re, code] of CATEGORY_KEYWORDS) if (re.test(text) && valid.has(code)) return code;
  return valid.has("festival") ? "festival" : [...valid][0];
}
