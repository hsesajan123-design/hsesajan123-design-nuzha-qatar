import type { Lang } from "@/lib/i18n/config";
import { QATAR_TZ } from "./time";

const loc = (lang: Lang) => (lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB");

export function formatMoney(amount: number | null | undefined, currency = "QAR", lang: Lang = "en") {
  if (amount == null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat(loc(lang), { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function formatDate(d: Date | string | null | undefined, lang: Lang, opts: Intl.DateTimeFormatOptions = {}) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T12:00:00Z` : d) : d;
  return new Intl.DateTimeFormat(loc(lang), { timeZone: QATAR_TZ, day: "numeric", month: "short", year: "numeric", ...opts }).format(date);
}

export function formatDateTime(d: Date | string | null | undefined, lang: Lang) {
  if (!d) return "—";
  return formatDate(d, lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZoneName: undefined }) + (lang === "ar" ? " (توقيت قطر)" : " (Qatar time)");
}

export function formatTime(d: Date | string, lang: Lang) {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat(loc(lang), { timeZone: QATAR_TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

export function formatNumber(n: number | null | undefined, lang: Lang, digits = 0) {
  if (n == null) return "—";
  return new Intl.NumberFormat(loc(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9؀-ۿ]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
