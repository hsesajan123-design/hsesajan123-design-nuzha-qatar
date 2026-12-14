import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { NEAR_VENUE_PAGES, VENUES } from "@/lib/content/events";
import { parseHotelFilters } from "@/lib/hotels/queries";
import { PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/site";
import { HotelsView } from "../../HotelsView";

export const dynamic = "force-dynamic";

function venueFor(slug: string) {
  const page = NEAR_VENUE_PAGES.find((p) => p.slug === slug);
  return page ? VENUES.find((v) => v.slug === page.venue) : undefined;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/hotels/near/[venue]">): Promise<Metadata> {
  const { lang, venue } = await params;
  const v = venueFor(venue);
  if (!v || !isLang(lang)) return {};
  return pageMeta(lang, `/hotels/near/${venue}`, lang === "ar" ? `فنادق قريبة من ${v.ar}` : `Hotels near ${v.en}`,
    lang === "ar" ? `قارن أسعار الفنادق القريبة من ${v.ar} مع المسافة إلى المكان.` : `Compare prices for hotels near ${v.en}, with distance to the venue and live provider links.`);
}

export default async function NearVenuePage({ params, searchParams }: PageProps<"/[lang]/hotels/near/[venue]">) {
  const { lang, venue } = await params;
  if (!isLang(lang)) notFound();
  const v = venueFor(venue);
  if (!v) notFound();
  const d = getDict(lang);
  const sp = await searchParams;
  const f = parseHotelFilters({ ...sp, destination: v.area });
  f.near = { lat: v.lat, lng: v.lng, radiusKm: 15, label: v.en };
  const title = lang === "ar" ? `فنادق قريبة من ${v.ar}` : `Hotels near ${v.en}`;
  return (
    <>
      <PageHero eyebrow={d.events.hotelsNear} title={title} text={lang === "ar" ? "الفنادق ضمن 15 كم مرتبة حسب القرب. تُحسب المسافات بخط مستقيم." : "Hotels within 15 km, nearest first. Distances are straight-line."} />
      <HotelsView lang={lang} d={d} f={f} basePath={`/${lang}/hotels/near/${venue}`} searchTerm={`${v.en}, Qatar`} />
    </>
  );
}
