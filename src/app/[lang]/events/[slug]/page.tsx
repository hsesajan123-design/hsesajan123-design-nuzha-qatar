import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { eventStayDates, getEvent } from "@/lib/events/queries";
import { searchHotels, filtersToParams } from "@/lib/hotels/queries";
import { areaName } from "@/lib/content/areas";
import { formatDateTime } from "@/lib/util/format";
import { Visual } from "@/components/Artwork";
import { EventStatus, eventArt, eventDateLabel, HotelCard, priceLabel } from "@/components/Cards";
import { FavButton } from "@/components/Favourites";
import { MapView } from "@/components/MapView";
import { Notice } from "@/components/ui";
import { nightsBetween } from "@/lib/util/time";
import { JsonLd, pageMeta, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const e = await getEvent(slug);
  if (!e || !isLang(lang)) return {};
  const title = lang === "ar" && e.title_ar ? e.title_ar : e.title_en;
  return { ...pageMeta(lang, `/events/${slug}`, title, (lang === "ar" && e.description_ar ? e.description_ar : e.description_en).slice(0, 160)), robots: e.is_demo ? { index: false } : undefined };
}

export default async function EventPage({ params }: PageProps<"/[lang]/events/[slug]">) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const e = await getEvent(slug);
  if (!e) notFound();
  const title = lang === "ar" && e.title_ar ? e.title_ar : e.title_en;
  const venue = (lang === "ar" ? e.venue_ar : e.venue_en) ?? e.venue_text;
  const stay = eventStayDates(e);
  const upcoming = e.status === "scheduled" || e.status === "postponed";
  const venueSlug = e.venue_slug;
  const hotels = upcoming && e.lat != null
    ? await searchHotels({ destination: e.area ?? "doha", q: { ...stay, adults: 2, children: 0, rooms: 1 }, stars: [], types: [], amenities: [], freeCancel: false, sort: "value", near: { lat: e.lat, lng: e.lng!, radiusKm: 15 } })
    : null;
  const hotelQs = `destination=${e.area ?? "doha"}&checkin=${stay.checkIn}&checkout=${stay.checkOut}&adults=2&children=0&rooms=1${venueSlug ? `&venue=${venueSlug}` : ""}`;
  const desc = lang === "ar" && e.description_ar ? e.description_ar : e.description_en;

  return (
    <article>
      {!e.is_demo && (
        <JsonLd data={{
          "@context": "https://schema.org", "@type": "Event", name: e.title_en, startDate: e.start_at, endDate: e.end_at ?? undefined, description: e.description_en || undefined,
          eventStatus: `https://schema.org/Event${e.status === "cancelled" ? "Cancelled" : e.status === "postponed" ? "Postponed" : "Scheduled"}`,
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: { "@type": "Place", name: e.venue_en ?? e.venue_text ?? "Qatar", address: { "@type": "PostalAddress", addressCountry: "QA" }, geo: e.lat != null ? { "@type": "GeoCoordinates", latitude: e.lat, longitude: e.lng } : undefined },
          offers: e.ticket_url ? { "@type": "Offer", url: e.ticket_url, price: e.is_free ? 0 : e.price_min ?? undefined, priceCurrency: e.currency ?? "QAR" } : undefined,
          isAccessibleForFree: e.is_free ?? undefined, url: `${SITE_URL}/${lang}/events/${slug}`,
        }} />
      )}
      <div className="relative h-64 md:h-80"><Visual src={e.image_url} alt={title} fallback={eventArt(e)} className="absolute inset-0 h-full w-full" /></div>
      <div className="container-x relative -mt-16">
        <div className="card p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">{lang === "ar" ? e.category_ar : e.category_en}</p>
              <h1 className="text-4xl font-semibold text-date-700 md:text-5xl">{title}</h1>
              <div className="mt-3"><EventStatus e={e} d={d} /></div>
            </div>
            <FavButton item={{ type: "event", slug, title, href: `/${lang}/events/${slug}` }} labels={{ add: d.fav.add, remove: d.fav.remove }} />
          </div>
          {e.status === "completed" && <div className="mt-4"><Notice>{d.events.pastNote}</Notice></div>}
          <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="label">{d.events.dates}</dt><dd className="text-date-700">{eventDateLabel(e, lang)}</dd></div>
            <div><dt className="label">{d.events.timing}</dt><dd className="num text-date-700">{e.timing_text ?? (e.all_day ? (lang === "ar" ? "طوال اليوم" : "All day") : "—")}</dd></div>
            <div><dt className="label">{d.events.venue}</dt><dd className="text-date-700">{venue ?? "—"}{e.area ? ` · ${areaName(e.area, lang)}` : ""}</dd></div>
            <div><dt className="label">{d.events.ticketPrices}</dt><dd className="text-date-700">{priceLabel(e, d, lang)}</dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {upcoming && <Link href={`/${lang}/hotels?${hotelQs}`} className="btn-primary">{d.events.findHotels}</Link>}
            {e.ticket_url && <a href={e.ticket_url} target="_blank" rel="noopener" className="btn-dark">{d.events.tickets} ↗</a>}
            {e.official_url && <a href={e.official_url} target="_blank" rel="noopener" className="btn-ghost">{d.events.officialSite} ↗</a>}
          </div>
        </div>
      </div>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-10">
          {desc && <section><p className="text-lg leading-relaxed text-date-700">{desc}</p></section>}
          {hotels && (
            <section>
              <h2 className="text-3xl font-semibold text-date-700">{d.events.hotelsNear}</h2>
              <p className="mb-4 text-sm text-muted">{formatDateTime(`${stay.checkIn}T12:00:00+03:00`, lang).split(",")[0]} → {formatDateTime(`${stay.checkOut}T12:00:00+03:00`, lang).split(",")[0]} · 2 {d.common.guests}. <Link className="font-semibold text-terracotta-600" href={`/${lang}/hotels?${hotelQs}`}>{d.hotel.changeDates} →</Link></p>
              <div className="space-y-4">
                {hotels.hotels.slice(0, 4).map((h) => (
                  <HotelCard key={h.id} h={h} lang={lang} d={d} nights={nightsBetween(stay.checkIn, stay.checkOut)}
                    qs={filtersToParams({ destination: h.area, q: { ...stay, adults: 2, children: 0, rooms: 1 }, stars: [], types: [], amenities: [], freeCancel: false, sort: "value" })} />
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="space-y-5">
          <div className="card space-y-3 p-5 text-sm">
            <p><span className="label">{d.events.source}</span>{e.source_website ? <a href={e.source_website} className="text-terracotta-600 underline" target="_blank" rel="noopener">{e.source_name}</a> : e.source_name ?? "—"}</p>
            <p><span className="label">{d.events.lastVerified}</span><span className="num">{e.last_verified_at ? formatDateTime(e.last_verified_at, lang) : d.events.unverified}</span></p>
            <p><span className="label">{d.events.lastChecked}</span><span className="num">{formatDateTime(e.last_checked_at, lang)}</span></p>
            <p><span className="label">{d.events.status}</span>{d.events.statuses[e.status as keyof typeof d.events.statuses]}</p>
          </div>
          {e.lat != null && (
            <MapView attribution={d.map.attribution} center={[e.lat, e.lng!]} zoom={12} className="h-72" fit points={[
              { id: "venue", lat: e.lat, lng: e.lng!, kind: "venue", label: venue ?? title, highlight: true },
              ...(hotels?.hotels ?? []).filter((h) => h.lat != null).map((h) => ({ id: h.id, lat: h.lat!, lng: h.lng!, kind: "hotel" as const, label: lang === "ar" && h.name_ar ? h.name_ar : h.name_en, href: `/${lang}/hotels/${h.slug}?checkin=${stay.checkIn}&checkout=${stay.checkOut}`, sub: h.distanceKm != null ? `${h.distanceKm} km` : undefined })),
            ]} />
          )}
        </aside>
      </div>
    </article>
  );
}
