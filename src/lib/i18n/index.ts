import en, { type Dict } from "./en";
import ar from "./ar";
import type { Lang } from "./config";
export * from "./config";
export type { Dict };

const dicts: Record<Lang, Dict> = { en, ar };
export function getDict(lang: Lang): Dict {
  return dicts[lang];
}

/** Simple {placeholder} interpolation. */
export function t(template: string, vars: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
