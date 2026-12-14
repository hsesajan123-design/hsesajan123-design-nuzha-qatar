import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { AREAS, AREA_BY_SLUG } from "@/lib/content/areas";
import { filtersToParams, searchHotels, type HotelFilters } from "@/lib/hotels/queries";
import { nightsBetween, qatarDate } from "@/lib/util/time";
import { SearchPanel } from "@/components/SearchPanel";
import { AutoForm } from "@/components/AutoForm";
import { HotelCard } from "@/components/Cards";
import { BestValue } from "@/components/BestValue";
import { ProviderLinks } from "@/components/ProviderLinks";
import { Notice } from "@/components/ui";

const FILTER_AMENITIES = ["pool", "wifi", "breakfast", "parking", "gym", "spa"] as const;
const TYPES = ["budget", "luxury", "family", "beachfront", "romantic", "business"] as const;

export async function HotelsView({ lang, d, f, basePath, hiddenExtra = {}, searchTerm }: { lang: Lang; d: Dict; f: HotelFilters; basePath: string; hiddenExtra?: Record<string, string>; searchTerm?: string }) {
  const { hotels, total, recommendations } = await searchHotels(f);
  const qs = filtersToParams(f);
  const nights = nightsBetween(f.q.checkIn, f.q.checkOut);
  const hiddenQuery = { destination: f.destination, checkin: f.q.checkIn, checkout: f.q.checkOut, adults: String(f.q.adults), children: String(f.q.children), rooms: String(f.q.rooms), ...hiddenExtra };
  const term = searchTerm ?? AREA_BY_SLUG[f.destination]?.searchTerm ?? "Doha, Qatar";
  const check = (name: string, value: string, on: boolean, label: string) => (
    <label key={value} className="flex cursor-pointer items-center gap-2 py-1 text-sm text-date-700">
      <input type="checkbox" name={name} value={value} defaultChecked={on} className="h-4 w-4 accent-terracotta-500" />
      {label}
    </label>
  );
  return (
    <>
      <section className="border-b border-line bg-sand-50">
        <div className="container-x py-6">
          <SearchPanel lang={lang} labels={d.search} areas={AREAS.map((a) => ({ slug: a.slug, name: a[lang] }))} initial={{ destination: f.destination, ...f.q }} today={qatarDate()} variant="bar" hidden={hiddenExtra} action={basePath} />
        </div>
      </section>
      <div className="container-x grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <aside id="filters" aria-label={d.hotels.filters} className="order-last scroll-mt-20 lg:order-none">
          <AutoForm action={basePath} className="card sticky top-20 space-y-5 p-5">
            {Object.entries(hiddenQuery).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <div className="flex items-center justify-between">
              <p className="font-display text-xl text-date-700">{d.hotels.filters}</p>
              <Link href={`${basePath}?${new URLSearchParams(hiddenQuery)}`} className="text-xs font-semibold text-terracotta-600">{d.hotels.clear}</Link>
            </div>
            <label className="block">
              <span className="label">{d.hotels.sort}</span>
              <select name="sort" defaultValue={f.sort} className="field">
                {(Object.keys(d.hotels.sortOptions) as (keyof Dict["hotels"]["sortOptions"])[]).map((k) => <option key={k} value={k}>{d.hotels.sortOptions[k]}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className="label">{d.hotels.priceRange} (QAR)</legend>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" name="min" min={0} step={50} placeholder={d.search.min} defaultValue={f.minPrice} className="field num" aria-label={`${d.hotels.priceRange} ${d.search.min}`} />
                <input type="number" name="max" min={0} step={50} placeholder={d.search.max} defaultValue={f.maxPrice} className="field num" aria-label={`${d.hotels.priceRange} ${d.search.max}`} />
              </div>
            </fieldset>
            <fieldset>
              <legend className="label">{d.hotels.stars}</legend>
              <div className="flex flex-wrap gap-x-4">{[5, 4, 3, 2].map((s) => check("stars", String(s), f.stars.includes(s), `${s}★`))}</div>
            </fieldset>
            <label className="block">
              <span className="label">{d.hotels.guestRating}</span>
              <select name="rating" defaultValue={f.minRating ?? ""} className="field">
                <option value="">{d.hotels.anyRating}</option>
                {[9, 8.5, 8, 7].map((r) => <option key={r} value={r}>{t(d.hotels.ratingPlus, { n: r })}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className="label">{d.hotels.type}</legend>
              {TYPES.map((ty) => check("type", ty, f.types.includes(ty), d.hotels.types[ty]))}
            </fieldset>
            <fieldset>
              <legend className="label">{d.hotels.facilities}</legend>
              {FILTER_AMENITIES.map((a) => check("amen", a, f.amenities.includes(a), d.amenities[a]))}
              {check("freecancel", "1", f.freeCancel, d.hotels.freeCancellation)}
            </fieldset>
            <noscript><button type="submit" className="btn-primary w-full">{d.hotels.apply}</button></noscript>
          </AutoForm>
        </aside>
        <div className="space-y-8">
          <a href="#filters" className="btn-ghost inline-flex lg:hidden">{d.hotels.filters} ↓</a>
          {f.invalidDates && <Notice tone="warn">{d.search.invalidDates}</Notice>}
          {recommendations.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold text-date-700">{d.bestValue.title}</h2>
              <p className="mb-4 text-sm text-muted">{d.bestValue.subtitle}</p>
              <BestValue recs={recommendations} lang={lang} d={d} qs={qs} />
            </section>
          )}
          <section aria-live="polite">
            <p className="mb-4 text-sm text-muted">{t(d.hotels.results, { n: hotels.length })}{hotels.length !== total ? ` / ${total}` : ""}</p>
            {hotels.length ? (
              <div className="space-y-4">{hotels.map((h) => <HotelCard key={h.id} h={h} lang={lang} d={d} qs={qs} nights={nights} />)}</div>
            ) : (
              <p className="card p-8 text-center text-muted">{d.hotels.noResults}</p>
            )}
          </section>
          <ProviderLinks term={term} q={f.q} d={d} lang={lang} />
        </div>
      </div>
    </>
  );
}
