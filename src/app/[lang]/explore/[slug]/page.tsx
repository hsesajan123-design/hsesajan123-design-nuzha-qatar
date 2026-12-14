import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { getDestination, tourismCategories } from "@/lib/content/queries";
import { searchHotels, filtersToParams } from "@/lib/hotels/queries";
import { eventsNear } from "@/lib/events/queries";
import { areaName } from "@/lib/content/areas";
import { Visual } from "@/components/Artwork";
import { EventCard, HotelCard } from "@/components/Cards";
import { FavButton } from "@/components/Favourites";
import { MapView } from "@/components/MapView";
import { Notice } from "@/components/ui";
import { addDays, defaultStay, nightsBetween, qatarDate } from "@/lib/util/time";
import { JsonLd, pageMeta, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/explore/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const x = await getDestination(slug);
  if (!x || !isLang(lang)) return {};
  return pageMeta(lang, `/explore/${slug}`, lang === "ar" ? x.name_ar : x.name_en, lang === "ar" ? x.summary_ar : x.summary_en);
}

export default async function DestinationPage({ params }: PageProps<"/[lang]/explore/[slug]">) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const x = await getDestination(slug);
  if (!x) notFound();
  const cats = await tourismCategories();
  const name = lang === "ar" ? x.name_ar : x.name_en;
  const stay = defaultStay();
  const q = { ...stay, adults: 2, children: 0, rooms: 1 };
  const hotels = x.lat != null ? await searchHotels({ destination: x.area, q, stars: [], types: [], amenities: [], freeCancel: false, sort: "value", near: { lat: x.lat, lng: x.lng!, radiusKm: 12 } }) : null;
  const today = qatarDate();
  const events = x.lat != null ? await eventsNear(x.lat, x.lng!, today, addDays(today, 30), 4) : [];
  const list = (items: string[], title: string) => items.length ? (
    <div className="card p-5"><h2 className="mb-2 text-xl font-semibold text-date-700">{title}</h2><ul className="space-y-1.5 text-date-700">{items.map((i) => <li key={i} className="flex gap-2"><span className="text-gold-500">◆</span>{i}</li>)}</ul></div>
  ) : null;
  return (
    <article>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TouristAttraction", name: x.name_en, alternateName: x.name_ar, description: x.summary_en, url: `${SITE_URL}/${lang}/explore/${slug}`, geo: x.lat != null ? { "@type": "GeoCoordinates", latitude: x.lat, longitude: x.lng } : undefined, isAccessibleForFree: x.is_free ?? undefined, sameAs: x.official_url ?? undefined }} />
      <div className="relative h-72 md:h-[28rem]">
        <Visual src={x.image_url} alt={name} fallback="desert" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-date-900/80 to-transparent">
          <div className="container-x flex items-end justify-between gap-4 pb-8 pt-24">
            <div>
              <p className="eyebrow mb-2 text-gold-300">{areaName(x.area, lang)}</p>
              <h1 className="text-4xl font-semibold text-cream md:text-6xl">{name}</h1>
              <p className="mt-2 max-w-2xl text-lg text-sand-100">{lang === "ar" ? x.summary_ar : x.summary_en}</p>
            </div>
            <FavButton item={{ type: "destination", slug, title: name, href: `/${lang}/explore/${slug}` }} labels={{ add: d.fav.add, remove: d.fav.remove }} />
          </div>
        </div>
        {x.image_credit && <p className="absolute end-3 top-3 rounded bg-cream/80 px-2 text-[10px] text-muted">© {x.image_credit}</p>}
      </div>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <p className="text-lg leading-relaxed text-date-700">{lang === "ar" ? x.description_ar : x.description_en}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {list(lang === "ar" ? x.attractions_ar : x.attractions_en, d.explore.attractions)}
            {list(lang === "ar" ? x.experiences_ar : x.experiences_en, d.explore.experiences)}
          </div>
          <Notice>{d.explore.checkOfficial}</Notice>
          {hotels && hotels.hotels.length > 0 && (
            <section>
              <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.explore.hotelsNearby}</h2>
              <div className="space-y-4">{hotels.hotels.slice(0, 3).map((h) => <HotelCard key={h.id} h={h} lang={lang} d={d} nights={nightsBetween(stay.checkIn, stay.checkOut)} qs={filtersToParams({ destination: h.area, q, stars: [], types: [], amenities: [], freeCancel: false, sort: "value" })} />)}</div>
            </section>
          )}
          {events.length > 0 && (
            <section>
              <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.explore.eventsNearby}</h2>
              <div className="grid gap-4 sm:grid-cols-2">{events.map((e) => <EventCard key={e.id} e={e} lang={lang} d={d} />)}</div>
            </section>
          )}
        </div>
        <aside className="space-y-5">
          <dl className="card space-y-3 p-5 text-sm">
            <div><dt className="label">{d.explore.visitorType}</dt><dd>{x.visitor_types.map((v) => d.explore.visitorTypes[v as keyof typeof d.explore.visitorTypes] ?? v).join(" · ")}</dd></div>
            {x.duration_en && <div><dt className="label">{d.explore.duration}</dt><dd className="num">{lang === "ar" ? x.duration_ar : x.duration_en}</dd></div>}
            {x.is_free === true && <div><dt className="label">{d.events.price}</dt><dd>{d.explore.free}</dd></div>}
            {x.official_url && <div><dt className="label">{d.explore.official}</dt><dd><a href={x.official_url} target="_blank" rel="noopener" className="text-terracotta-600 underline">{new URL(x.official_url).hostname} ↗</a></dd></div>}
            <div><dt className="label">{d.explore.collections}</dt><dd className="flex flex-wrap gap-1.5 pt-1">{x.categories.map((c) => { const cat = cats.find((k) => k.code === c); return <Link key={c} href={`/${lang}/explore/collections/${c}`} className="chip hover:border-gold-400">{cat ? (lang === "ar" ? cat.name_ar : cat.name_en) : c}</Link>; })}</dd></div>
          </dl>
          {x.lat != null && <MapView attribution={d.map.attribution} center={[x.lat, x.lng!]} zoom={12} className="h-72" fit points={[{ id: slug, lat: x.lat, lng: x.lng!, kind: "destination", label: name, highlight: true }, ...(hotels?.hotels ?? []).slice(0, 6).filter((h) => h.lat != null).map((h) => ({ id: h.id, lat: h.lat!, lng: h.lng!, kind: "hotel" as const, label: lang === "ar" && h.name_ar ? h.name_ar : h.name_en, href: `/${lang}/hotels/${h.slug}` }))]} />}
        </aside>
      </div>
    </article>
  );
}
