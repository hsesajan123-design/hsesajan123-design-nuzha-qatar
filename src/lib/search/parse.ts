/**
 * Rule-based natural-language search → structured filters (no AI required).
 * Supports English and Arabic phrasing such as "family hotels with pool under QAR 500",
 * "free events this weekend", "hotels near Lusail Stadium", "activities for children".
 */
import { AREAS } from "@/lib/content/areas";
import { VENUES } from "@/lib/content/events";

export interface ParsedSearch {
  target: "hotels" | "events" | "explore";
  path: string; // without /lang prefix
  params: Record<string, string>;
  chips: { en: string; ar: string }[];
}

const has = (s: string, re: RegExp) => re.test(s);

export function parseSmartQuery(input: string): ParsedSearch {
  const s = ` ${input.toLowerCase().replace(/[،,.!?]/g, " ").replace(/\s+/g, " ")} `;
  const chips: ParsedSearch["chips"] = [];
  const params: Record<string, string> = {};

  const isEvents = has(s, /\b(events?|happening|concerts?|festivals?|shows?|matches?|exhibitions?|tickets?)\b|فعالي|حفل|مهرجان|معرض|مباراة/);
  const isActivities = !isEvents && has(s, /\b(activities|things to do|attractions?|places|visit|sightseeing)\b|أنشطة|أماكن|معالم|ماذا أفعل/);
  const kids = has(s, /\b(kids?|children|child|family|families)\b|أطفال|عائل/);
  const free = has(s, /\bfree\b(?! cancel)|مجاني(?!.*إلغاء)/);

  const when =
    has(s, /\btoday|tonight\b|اليوم|الليلة/) ? "today"
    : has(s, /\btomorrow\b|غدا|غداً/) ? "tomorrow"
    : has(s, /\bweekend\b|نهاية الأسبوع|الويكند/) ? "weekend"
    : has(s, /\bthis week\b|هذا الأسبوع/) ? "week"
    : has(s, /\bthis month\b|هذا الشهر/) ? "month"
    : undefined;

  if (isEvents) {
    if (when) { params.when = when; chips.push({ en: `When: ${when}`, ar: `متى: ${when}` }); }
    if (free) { params.price = "free"; chips.push({ en: "Free", ar: "مجانية" }); }
    if (kids) { params.family = "1"; chips.push({ en: "Family-friendly", ar: "مناسبة للعائلات" }); }
    const groups: [RegExp, string, string, string][] = [
      [/\b(football|sport|sports|match|tennis|racing|motogp|cricket)\b|رياض|كرة/, "sports", "Sports", "رياضة"],
      [/\b(concerts?|music|comedy|theatre|theater)\b|حفل|موسيق|كوميدي|مسرح/, "entertainment", "Entertainment", "ترفيه"],
      [/\b(culture|cultural|heritage|art|museum)\b|ثقاف|تراث|فن/, "cultural", "Cultural", "ثقافة"],
      [/\b(exhibitions?|expo|conference|business|trade)\b|معرض|مؤتمر/, "exhibitions", "Exhibitions", "معارض"],
      [/\b(food|culinary|restaurant)\b|طعام|مطاعم|أكل/, "food", "Food", "طعام"],
      [/\b(ramadan|eid|national day)\b|رمضان|عيد|اليوم الوطني/, "seasonal", "Seasonal", "موسمية"],
    ];
    for (const [re, g, en, ar] of groups) if (re.test(s)) { params.group = g; chips.push({ en, ar }); break; }
    return { target: "events", path: "/events", params, chips };
  }

  if (isActivities) {
    const code = free ? "free" : kids ? "family" : has(s, /\bdesert|dunes?|safari\b|صحراء|كثبان/) ? "desert" : has(s, /\bbeach|island\b|شاطئ|جزيرة/) ? "beach" : has(s, /\bmuseum|culture|heritage\b|متحف|ثقاف|تراث/) ? "culture" : undefined;
    if (code) {
      chips.push({ en: `Collection: ${code}`, ar: `مجموعة: ${code}` });
      return { target: "explore", path: `/explore/collections/${code}`, params, chips };
    }
    return { target: "explore", path: "/explore", params, chips };
  }

  // Hotels (default)
  const price = s.match(/(?:under|below|less than|max(?:imum)?|up to|<|أقل من|تحت|حتى|بحد أقصى)\s*(?:qar|qr|ر\.?ق|ريال)?\s*(\d{2,5})/) ?? s.match(/(\d{2,5})\s*(?:qar|qr|riyals?|ريال)/);
  if (price) { params.max = price[1]; chips.push({ en: `Under QAR ${price[1]}/night`, ar: `أقل من ${price[1]} ر.ق/ليلة` }); }
  const over = s.match(/(?:over|above|more than|أكثر من|فوق)\s*(?:qar|qr|ريال)?\s*(\d{2,5})/);
  if (over) params.min = over[1];

  const venue = VENUES.find((v) => s.includes(v.en.toLowerCase()) || s.includes(v.en.toLowerCase().replace(" international", "")) || s.includes(v.ar) || (v.slug === "qncc" && /\bqncc\b|convention centre|convention center/.test(s)) || (v.slug === "decc" && /\bdecc\b|exhibition (and|&) convention/.test(s)));
  if (venue && has(s, /\bnear|close to|next to|around\b|قرب|قريب|بجانب/)) {
    params.venue = venue.slug;
    params.destination = venue.area;
    chips.push({ en: `Near ${venue.en}`, ar: `قرب ${venue.ar}` });
  } else {
    const area = AREAS.filter((a) => a.slug !== "doha").find((a) => s.includes(a.en.toLowerCase().split(" ")[0]) && a.en.toLowerCase().split(" ")[0].length > 3 || s.includes(a.ar.split(" ")[0]));
    if (area) { params.destination = area.slug; chips.push({ en: area.en, ar: area.ar }); }
    else if (has(s, /\bdoha\b|الدوحة/)) { params.destination = "doha"; chips.push({ en: "Doha", ar: "الدوحة" }); }
  }

  const types: string[] = [];
  if (kids) types.push("family");
  if (has(s, /\bluxury|5[- ]?star|five[- ]star\b|فاخر|خمس نجوم/)) types.push("luxury");
  if (has(s, /\bbudget|cheap|affordable|economy\b|رخيص|اقتصادي/)) { types.push("budget"); params.sort = "cheapest"; }
  if (has(s, /\bbeach|beachfront|seaside\b|شاطئ/)) types.push("beachfront");
  if (has(s, /\bromantic|honeymoon|couples?\b|رومانس|شهر العسل/)) types.push("romantic");
  if (has(s, /\bbusiness\b|أعمال/)) types.push("business");
  if (types.length) { params.type = [...new Set(types)].join(","); for (const t of new Set(types)) chips.push({ en: t, ar: t }); }

  const amen: string[] = [];
  if (has(s, /\bpools?|swimming\b|مسبح|مسابح/)) amen.push("pool");
  if (has(s, /\bspa\b|سبا/)) amen.push("spa");
  if (has(s, /\bgym|fitness\b|صالة رياضية|جيم/)) amen.push("gym");
  if (has(s, /\bparking\b|موقف/)) amen.push("parking");
  if (has(s, /\bbreakfast\b|إفطار|فطور/)) amen.push("breakfast");
  if (has(s, /\bwi-?fi|internet\b|واي فاي/)) amen.push("wifi");
  if (amen.length) { params.amen = amen.join(","); for (const a of amen) chips.push({ en: a, ar: a }); }
  if (has(s, /free cancel|إلغاء مجاني/)) { params.freecancel = "1"; chips.push({ en: "Free cancellation", ar: "إلغاء مجاني" }); }
  if (has(s, /\bbest rated|top rated|highest rated\b|الأعلى تقييم/)) params.sort = "rating";
  const stars = s.match(/(\d)\s*[- ]?\s*(?:star|نجوم)/);
  if (stars) params.stars = stars[1];
  if (when === "weekend" || has(s, /\bweekend\b/)) chips.push({ en: "This weekend", ar: "نهاية هذا الأسبوع" });
  return { target: "hotels", path: "/hotels", params, chips };
}
