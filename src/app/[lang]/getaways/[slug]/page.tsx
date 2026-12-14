import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang, t } from "@/lib/i18n";
import { GETAWAYS } from "@/lib/content/getaways";
import { listDestinations } from "@/lib/content/queries";
import { listEvents } from "@/lib/events/queries";
import { parseHotelFilters, searchHotels, filtersToParams } from "@/lib/hotels/queries";
import { Artwork } from "@/components/Artwork";
import { BestValue } from "@/components/BestValue";
import { DestinationCard, EventCard } from "@/components/Cards";
import { Notice } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return GETAWAYS.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/getaways/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const g = GETAWAYS.find((x) => x.slug === slug);
  if (!g || !isLang(lang)) return {};
  return pageMeta(lang, `/getaways/${slug}`, lang === "ar" ? g.ar : g.en, lang === "ar" ? g.introAr : g.introEn);
}

export default async function GetawayPage({ params }: PageProps<"/[lang]/getaways/[slug]">) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const g = GETAWAYS.find((x) => x.slug === slug);
  if (!g) notFound();
  const d = getDict(lang);
  const hs = g.hotelSearch;
  const f = parseHotelFilters({ destination: hs.destination, type: hs.type, amen: hs.amen, sort: hs.sort, max: hs.max ? String(hs.max) : undefined, adults: String(hs.adults ?? 2), children: String(hs.children ?? 0) });
  const [hotels, dests, events] = await Promise.all([
    searchHotels(f),
    listDestinations(),
    listEvents({ when: "month", group: g.eventGroup, family: g.eventFamily ?? false, price: g.slug === "budget-staycation" ? "free" : undefined, view: "list" }, new Date(), 3),
  ]);
  const qs = filtersToParams(f);
  return (
    <article>
      <div className="relative h-64 md:h-80">
        <Artwork kind={g.art} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-date-900/75 to-transparent">
          <div className="container-x pb-8 pt-24">
            <p className="eyebrow mb-2 text-gold-300">{d.nav.getaways}</p>
            <h1 className="text-4xl font-semibold text-cream md:text-6xl">{lang === "ar" ? g.ar : g.en}</h1>
            <p className="mt-2 max-w-2xl text-lg text-sand-100">{lang === "ar" ? g.introAr : g.introEn}</p>
          </div>
        </div>
      </div>
      <div className="container-x space-y-12 py-10">
        <Notice>{d.getaways.notBooking}</Notice>
        <section>
          <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.getaways.itinerary}</h2>
          <ol className="grid gap-4 md:grid-cols-2">
            {g.days.map((day, i) => (
              <li key={i} className="card p-5">
                <p className="eyebrow mb-2">{t(d.getaways.day, { n: i + 1 })}</p>
                <ul className="space-y-2 text-date-700">{day[lang].map((s) => <li key={s} className="flex gap-2"><span className="text-gold-500">◆</span>{s}</li>)}</ul>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-3xl font-semibold text-date-700">{d.getaways.stay}</h2>
            <Link href={`/${lang}/hotels?${qs}`} className="btn-primary">{d.getaways.findStays}</Link>
          </div>
          <BestValue recs={hotels.recommendations.slice(0, 3)} lang={lang} d={d} qs={qs} />
        </section>
        <section>
          <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.nav.explore}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{dests.filter((x) => g.destinations.includes(x.slug)).map((x) => <DestinationCard key={x.slug} x={x} lang={lang} d={d} compact />)}</div>
        </section>
        {events.length > 0 && (
          <section>
            <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.nav.events}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <EventCard key={e.id} e={e} lang={lang} d={d} />)}</div>
          </section>
        )}
      </div>
    </article>
  );
}
