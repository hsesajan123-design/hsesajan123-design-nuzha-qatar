export const LANGS = ["en", "ar"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";
export const isLang = (s: string): s is Lang => (LANGS as readonly string[]).includes(s);
export const dir = (lang: Lang) => (lang === "ar" ? "rtl" : "ltr");
/** Pick the localised column from a record with *_en / *_ar fields. */
export function pick<T extends Record<string, unknown>>(row: T, field: string, lang: Lang): string {
  const v = row[`${field}_${lang}`] as string | undefined;
  return v && v.trim() ? v : ((row[`${field}_en`] as string) ?? "");
}
