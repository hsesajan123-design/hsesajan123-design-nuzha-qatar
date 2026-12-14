import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { parseHotelFilters } from "@/lib/hotels/queries";
import { PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/site";
import { HotelsView } from "./HotelsView";
import { VENUES } from "@/lib/content/events";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/hotels">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return pageMeta(ar ? "ar" : "en", "/hotels", ar ? "أفضل الفنادق في قطر – مقارنة الأسعار" : "Best hotels in Qatar – hotel price comparison",
    ar ? "قارن أسعار الفنادق في الدوحة ولوسيل واللؤلؤة والوكرة من مواقع حجز متعددة. فنادق رخيصة وعائلية وفاخرة." : "Compare hotel prices in Doha, Lusail, The Pearl and Al Wakrah across booking sites. Cheap hotels in Doha, family hotels and luxury stays.");
}

export default async function HotelsPage({ params, searchParams }: PageProps<"/[lang]/hotels">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const sp = await searchParams;
  const f = parseHotelFilters(sp);
  const venue = VENUES.find((v) => v.slug === sp.venue);
  if (venue) f.near = { lat: venue.lat, lng: venue.lng, radiusKm: 15, label: venue.en };
  return (
    <>
      <PageHero eyebrow={d.bestValue.title} title={venue ? `${d.events.hotelsNear}: ${venue[lang]}` : d.hotels.title} text={d.hotels.subtitle} />
      <HotelsView lang={lang} d={d} f={f} basePath={`/${lang}/hotels`} hiddenExtra={venue ? { venue: venue.slug } : {}} searchTerm={venue ? `${venue.en}, Qatar` : undefined} />
    </>
  );
}
