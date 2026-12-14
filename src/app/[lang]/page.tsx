import Link from "next/link";
import type { Metadata } from "next";
import { getDict, isLang, type Lang } from "@/lib/i18n";
import { AREAS } from "@/lib/content/areas";
import { GETAWAYS } from "@/lib/content/getaways";
import { Artwork } from "@/components/Artwork";
import { SearchPanel } from "@/components/SearchPanel";
import { BestValue } from "@/components/BestValue";
import { DestinationCard, EventCard } from "@/components/Cards";
import { SectionHeading } from "@/components/ui";
import { featuredHotels, filtersToParams } from "@/lib/hotels/queries";
import { listEvents } from "@/lib/events/queries";
import { listDestinations } from "@/lib/content/queries";
import { defaultStay, qatarDate } from "@/lib/util/time";
import { JsonLd, pageMeta, SITE_URL } from "@/lib/site";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const l = (isLang(lang) ? lang : "en") as Lang;
  const d = getDict(l);
  return pageMeta(l, "/", l === "ar" ? "نُزهة قطر – اكتشف، قارن، استمتع" : "NUZHA QATAR – Discover. Compare. Escape.", d.home.heroText);
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const stay = defaultStay();
  const q = { ...stay, adults: 2, children: 0, rooms: 1 };
  const [hotels, events, destinations, freeEvents] = await Promise.all([
    featuredHotels(q),
    listEvents({ when: "upcoming", family: false, view: "list" }, new Date(), 6),
    listDestinations(),
    listEvents({ when: "month", price: "free", family: false, view: "list" }, new Date(), 3),
  ]);
  const qs = filtersToParams({ destination: "doha", q, stars: [], types: [], amenities: [], freeCancel: false, sort: "value" });
  const areas = AREAS.map((a) => ({ slug: a.slug, name: a[lang] }));
  const featured = destinations.filter((x) => x.featured).slice(0, 4);
  const free = destinations.filter((x) => x.is_free === true).slice(0, 3);
  const exp = [
    { art: "desert" as const, title: lang === "ar" ? "ليلة في مخيم صحراوي" : "A night in a desert camp", text: lang === "ar" ? "الكثبان والنجوم والبحر الداخلي" : "Dunes, stars and the Inland Sea", href: `/${lang}/getaways/desert-escape` },
    { art: "corniche" as const, title: lang === "ar" ? "رحلة بالمركب التقليدي" : "Sunset dhow cruise", text: lang === "ar" ? "خليج الدوحة عند الغروب" : "Doha Bay at golden hour", href: `/${lang}/explore/doha-corniche` },
    { art: "island" as const, title: lang === "ar" ? "يوم على الجزيرة" : "An island day", text: lang === "ar" ? "شواطئ هادئة على بعد دقائق" : "Calm beaches minutes from the city", href: `/${lang}/explore/banana-island` },
  ];

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "NUZHA QATAR", alternateName: "نُزهة قطر", url: `${SITE_URL}/${lang}`, inLanguage: lang, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/${lang}/search?q={query}`, "query-input": "required name=query" } }} />
      <section className="relative overflow-hidden">
        <Artwork kind="hero" className="absolute inset-0 h-full w-full" title={lang === "ar" ? "كثبان قطر الذهبية عند الغروب" : "Qatar's golden dunes at sunset"} />
        <div className="absolute inset-0 bg-gradient-to-b from-ivory/10 via-transparent to-ivory/60" />
        <div className="container-x relative pb-12 pt-16 md:pb-16 md:pt-28">
          <p className="eyebrow mb-4 text-date-700">{d.brand.full} · {d.brand.tagline}</p>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.05] text-date-900 md:text-7xl">{d.home.heroTitle}</h1>
          <p className="mt-5 max-w-xl text-lg text-date-700 md:text-xl">{d.home.heroText}</p>
          <p className="mt-1 max-w-xl text-base text-date-500" lang={lang === "en" ? "ar" : "en"} dir={lang === "en" ? "rtl" : "ltr"}>{lang === "en" ? "اكتشف قطر، قارن أفضل عروض الفنادق واستمتع بتجارب لا تُنسى." : "Discover Qatar, compare the best hotel deals and experience unforgettable moments."}</p>
          <div className="mt-10">
            <SearchPanel lang={lang} labels={d.search} areas={areas} initial={{ destination: "doha", ...stay, adults: 2, children: 0, rooms: 1 }} today={qatarDate()} />
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow="01" title={d.home.findStay} text={d.home.findStayText} />
        <div className="flex flex-wrap gap-2">
          {(["budget", "luxury", "family", "beachfront", "romantic", "business"] as const).map((ty) => (
            <Link key={ty} href={`/${lang}/hotels?${qs}&type=${ty}`} className="chip px-4 py-2 text-sm hover:border-gold-400 hover:bg-sand-50">{d.hotels.types[ty]}</Link>
          ))}
          <Link href={`/${lang}/hotels?${qs}&amen=pool`} className="chip px-4 py-2 text-sm hover:border-gold-400">{d.amenities.pool}</Link>
          <Link href={`/${lang}/hotels?${qs}&freecancel=1`} className="chip px-4 py-2 text-sm hover:border-gold-400">{d.hotels.freeCancellation}</Link>
        </div>
      </section>

      <section className="bg-sand-50 py-16">
        <div className="container-x">
          <SectionHeading eyebrow={d.bestValue.title} title={d.home.bestDeals} text={d.home.bestDealsText} href={`/${lang}/hotels?${qs}`} linkLabel={d.home.viewAll} />
          <BestValue recs={hotels.recommendations} lang={lang} d={d} qs={qs} />
          {!hotels.recommendations.length && <p className="text-muted">{d.hotels.noPrice}</p>}
        </div>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow={d.nav.events} title={d.home.happening} text={d.home.happeningText} href={`/${lang}/events`} linkLabel={d.home.viewAll} />
        {events.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <EventCard key={e.id} e={e} lang={lang} d={d} />)}</div>
        ) : <p className="text-muted">{d.events.noEvents}</p>}
      </section>

      <section className="bg-sand-50 py-16">
        <div className="container-x">
          <SectionHeading eyebrow={d.nav.explore} title={d.home.explore} text={d.home.exploreText} href={`/${lang}/explore`} linkLabel={d.home.viewAll} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{featured.map((x) => <DestinationCard key={x.slug} x={x} lang={lang} d={d} />)}</div>
        </div>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow="0 QAR" title={d.home.free} text={d.home.freeText} href={`/${lang}/explore/collections/free`} linkLabel={d.home.viewAll} />
        <div className="grid gap-5 md:grid-cols-3">
          {free.map((x) => <DestinationCard key={x.slug} x={x} lang={lang} d={d} compact />)}
        </div>
        {freeEvents.length > 0 && (
          <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-cream">
            {freeEvents.map((e) => (
              <li key={e.id}><Link href={`/${lang}/events/${e.slug}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-sand-50"><span className="font-medium text-date-700">{lang === "ar" && e.title_ar ? e.title_ar : e.title_en}</span><span className="text-sm text-emerald-700">{d.events.freeEntry}</span></Link></li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-date-700 py-16 text-cream">
        <div className="container-x">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow mb-2 text-gold-300">{d.nav.getaways}</p>
              <h2 className="text-3xl font-semibold md:text-4xl">{d.home.getaways}</h2>
              <p className="mt-2 text-sand-200">{d.home.getawaysText}</p>
            </div>
            <Link href={`/${lang}/getaways`} className="text-sm font-semibold text-gold-300 hover:text-cream">{d.home.viewAll} →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GETAWAYS.slice(0, 4).map((g) => (
              <Link key={g.slug} href={`/${lang}/getaways/${g.slug}`} className="group overflow-hidden rounded-2xl bg-date-900/40 ring-1 ring-white/10 hover:ring-gold-400">
                <Artwork kind={g.art} className="aspect-[4/3] w-full" />
                <div className="p-4">
                  <h3 className="text-xl font-semibold">{lang === "ar" ? g.ar : g.en}</h3>
                  <p className="mt-1 text-sm text-sand-200">{lang === "ar" ? g.introAr : g.introEn}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <SectionHeading eyebrow={d.search.destination} title={d.home.popular} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {AREAS.filter((a) => a.slug !== "doha").slice(0, 8).map((a) => (
            <Link key={a.slug} href={`/${lang}/hotels?${qs.replace("destination=doha", `destination=${a.slug}`)}`} className="card flex items-center justify-between px-5 py-4 hover:border-gold-400">
              <span className="font-display text-xl text-date-700">{a[lang]}</span>
              <span className="text-gold-500">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x pb-8">
        <SectionHeading eyebrow={d.home.special} title={d.home.special} text={d.home.specialText} />
        <div className="grid gap-5 md:grid-cols-3">
          {exp.map((x) => (
            <Link key={x.href} href={x.href} className="card overflow-hidden hover:shadow-[var(--shadow-lift)]">
              <Artwork kind={x.art} className="aspect-[16/9] w-full" />
              <div className="p-5"><h3 className="text-xl font-semibold text-date-700">{x.title}</h3><p className="text-sm text-muted">{x.text}</p></div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
