import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import type { HotelSummary } from "@/lib/hotels/model";
import type { EventRow } from "@/lib/events/queries";
import type { DestinationRow } from "@/lib/content/queries";
import { areaName } from "@/lib/content/areas";
import { formatDate, formatMoney, formatTime } from "@/lib/util/format";
import { Visual, type ArtKind } from "./Artwork";
import { FavButton } from "./Favourites";
import { DemoBadge, FreshnessBadge, Rating, SponsoredBadge, Stars } from "./ui";

const HOTEL_ART: ArtKind[] = ["city", "pearl", "beach", "desert", "souq", "corniche", "island"];
export function hotelArt(h: { categories: string[]; area: string; slug: string }): ArtKind {
  if (h.categories.includes("beachfront")) return "beach";
  if (h.area === "sealine" || h.area === "north") return "desert";
  if (h.area === "msheireb") return "souq";
  if (h.area === "the-pearl") return "pearl";
  return HOTEL_ART[h.slug.length % HOTEL_ART.length] === "desert" ? "city" : HOTEL_ART[h.slug.length % HOTEL_ART.length];
}

export function HotelCard({ h, lang, d, qs, nights }: { h: HotelSummary; lang: Lang; d: Dict; qs: string; nights: number }) {
  const name = lang === "ar" && h.name_ar ? h.name_ar : h.name_en;
  const href = `/${lang}/hotels/${h.slug}?${qs}`;
  return (
    <article className="card group grid overflow-hidden transition hover:shadow-[var(--shadow-lift)] sm:grid-cols-[260px_1fr]">
      <Link href={href} className="relative block aspect-[16/10] sm:aspect-auto sm:h-full">
        <Visual src={h.images[0]?.url} alt={name} fallback={hotelArt(h)} className="absolute inset-0 h-full w-full" />
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          {h.is_demo && <DemoBadge d={d} />}
          {h.is_sponsored && <SponsoredBadge d={d} />}
        </div>
      </Link>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Stars n={h.star_rating} label={h.star_rating ? t(d.hotels.stars_n, { n: h.star_rating }) : undefined} />
              <span className="text-xs text-muted">{areaName(h.area, lang)}</span>
              {h.distanceKm != null && <span className="text-xs text-muted">· {t(d.events.distance, { n: h.distanceKm })}</span>}
            </div>
            <h3 className="text-2xl font-semibold leading-tight text-date-700"><Link href={href} className="hover:text-terracotta-600">{name}</Link></h3>
          </div>
          <FavButton item={{ type: "hotel", slug: h.slug, title: name, href: `/${lang}/hotels/${h.slug}` }} labels={{ add: d.fav.add, remove: d.fav.remove }} />
        </div>
        <Rating score={h.guest_rating} reviews={h.review_count} d={d} lang={lang} />
        <ul className="flex flex-wrap gap-1.5">
          {h.amenities.slice(0, 5).map((a) => <li key={a} className="chip">{d.amenities[a as keyof Dict["amenities"]] ?? a}</li>)}
          {h.hasFreeCancellation && <li className="chip border-emerald-200 text-emerald-800">{d.hotels.freeCancellation}</li>}
        </ul>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
          {h.minNightly != null ? (
            <div>
              <p className="text-xs text-muted">{d.hotels.from} <span className="font-medium">{h.bestProvider}</span></p>
              <p className="text-2xl font-semibold text-date-700"><span className="num">{formatMoney(h.minNightly, h.currency, lang)}</span> <span className="text-sm font-normal text-muted">{d.hotels.perNight}</span></p>
              <p className="text-xs text-muted"><span className="num">{formatMoney(h.minTotal, h.currency, lang)}</span> {nights === 1 ? d.hotels.totalOne : t(d.hotels.total, { n: nights })} · {t(d.hotels.providersCount, { n: h.offerCount, p: h.providerCount })}</p>
              {h.priceFreshness && <div className="mt-1.5"><FreshnessBadge f={h.priceFreshness} d={d} at={h.priceVerifiedAt} lang={lang} /></div>}
            </div>
          ) : (
            <p className="text-sm text-muted">{d.hotels.noPrice}</p>
          )}
          <Link href={href} className="btn-dark">{d.hotels.viewHotel}</Link>
        </div>
      </div>
    </article>
  );
}

export function eventArt(e: Pick<EventRow, "group_code" | "category_code">): ArtKind {
  if (e.category_code === "desert-safari" || e.category_code === "camping") return "desert";
  if (e.group_code === "cultural") return "culture";
  if (e.group_code === "exhibitions") return "city";
  if (e.group_code === "food") return "souq";
  if (e.group_code === "tourism") return "beach";
  if (e.group_code === "sports") return "corniche";
  return "pearl";
}

export function EventStatus({ e, d }: { e: Pick<EventRow, "status" | "verification" | "is_demo">; d: Dict }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {e.is_demo && <DemoBadge d={d} kind="event" />}
      {e.status !== "scheduled" && (
        <span className={`badge ${e.status === "cancelled" ? "bg-red-50 text-red-800 ring-1 ring-red-200" : e.status === "postponed" ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200" : "bg-stone-100 text-stone-600"}`}>{d.events.statuses[e.status as keyof Dict["events"]["statuses"]]}</span>
      )}
      {!e.is_demo && e.verification === "unverified" && <span className="badge bg-amber-50 text-amber-800 ring-1 ring-amber-200">{d.events.unverified}</span>}
    </span>
  );
}

export function eventDateLabel(e: Pick<EventRow, "start_at" | "end_at" | "all_day">, lang: Lang) {
  const s = new Date(e.start_at);
  const en = e.end_at ? new Date(e.end_at) : null;
  const sameDay = en && formatDate(s, lang) === formatDate(en, lang);
  const range = en && !sameDay ? `${formatDate(s, lang, { year: undefined })} – ${formatDate(en, lang)}` : formatDate(s, lang, { weekday: "short" });
  return e.all_day || !sameDay ? range : `${range}, ${formatTime(s, lang)}`;
}

export function priceLabel(e: Pick<EventRow, "is_free" | "price_min" | "price_max" | "currency">, d: Dict, lang: Lang) {
  if (e.is_free === true) return d.events.freeEntry;
  if (e.price_min != null) {
    return e.price_max != null && e.price_max !== e.price_min
      ? t(d.events.priceRange, { min: formatMoney(e.price_min, e.currency ?? "QAR", lang), max: formatMoney(e.price_max, e.currency ?? "QAR", lang) })
      : formatMoney(e.price_min, e.currency ?? "QAR", lang);
  }
  return d.events.freeUnverified;
}

export function EventCard({ e, lang, d }: { e: EventRow; lang: Lang; d: Dict }) {
  const title = lang === "ar" && e.title_ar ? e.title_ar : e.title_en;
  const venue = (lang === "ar" ? e.venue_ar : e.venue_en) ?? e.venue_text;
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:shadow-[var(--shadow-lift)]">
      <Link href={`/${lang}/events/${e.slug}`} className="relative block aspect-[16/9]">
        <Visual src={e.image_url} alt={title} fallback={eventArt(e)} className="absolute inset-0 h-full w-full" />
        <span className="absolute start-3 top-3 rounded-lg bg-cream/95 px-2.5 py-1 text-center shadow-sm">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-terracotta-600">{formatDate(e.start_at, lang, { day: undefined, year: undefined, month: "short" })}</span>
          <span className="num block font-display text-xl leading-none text-date-700">{formatDate(e.start_at, lang, { month: undefined, year: undefined, day: "numeric" })}</span>
        </span>
        <div className="absolute end-3 top-3"><FavButton item={{ type: "event", slug: e.slug, title, href: `/${lang}/events/${e.slug}` }} labels={{ add: d.fav.add, remove: d.fav.remove }} /></div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="eyebrow">{lang === "ar" ? e.category_ar : e.category_en}</p>
        <h3 className="text-xl font-semibold leading-snug text-date-700"><Link href={`/${lang}/events/${e.slug}`} className="hover:text-terracotta-600">{title}</Link></h3>
        <p className="text-sm text-muted">{eventDateLabel(e, lang)}{venue ? ` · ${venue}` : ""}</p>
        <p className="text-sm font-medium text-date-700">{priceLabel(e, d, lang)}</p>
        <div className="mt-auto pt-2"><EventStatus e={e} d={d} /></div>
      </div>
    </article>
  );
}

export function DestinationCard({ x, lang, d, compact = false }: { x: DestinationRow; lang: Lang; d: Dict; compact?: boolean }) {
  const name = lang === "ar" ? x.name_ar : x.name_en;
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-line bg-cream shadow-[var(--shadow-soft)]">
      <Link href={`/${lang}/explore/${x.slug}`} className="block">
        <div className={`relative ${compact ? "aspect-[4/3]" : "aspect-[4/5]"}`}>
          <Visual src={x.image_url} alt={name} fallback="desert" className="absolute inset-0 h-full w-full transition duration-500 group-hover:scale-[1.03]" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-date-900/80 via-date-900/30 to-transparent p-5 pt-16">
            <h3 className="text-2xl font-semibold text-cream">{name}</h3>
            {!compact && <p className="mt-1 line-clamp-2 text-sm text-sand-100">{lang === "ar" ? x.summary_ar : x.summary_en}</p>}
            {x.is_free === true && <span className="badge mt-2 bg-cream/90 text-date-700">{d.explore.free}</span>}
          </div>
        </div>
      </Link>
      <div className="absolute end-3 top-3"><FavButton item={{ type: "destination", slug: x.slug, title: name, href: `/${lang}/explore/${x.slug}` }} labels={{ add: d.fav.add, remove: d.fav.remove }} /></div>
    </article>
  );
}
