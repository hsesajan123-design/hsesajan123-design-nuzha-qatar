import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { hotelsForMap } from "@/lib/hotels/queries";
import { venues } from "@/lib/events/queries";
import { listDestinations } from "@/lib/content/queries";
import { AREAS } from "@/lib/content/areas";
import { MapView, type MapPoint } from "@/components/MapView";
import { PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/map">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return pageMeta(ar ? "ar" : "en", "/map", ar ? "خريطة قطر التفاعلية" : "Interactive Qatar map – hotels, venues and attractions", ar ? "الفنادق وأماكن الفعاليات والوجهات على خريطة واحدة." : "Hotels, event venues, destinations and popular areas on one map.");
}

export default async function MapPage({ params, searchParams }: PageProps<"/[lang]/map">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const sp = await searchParams;
  const focus = typeof sp.focus === "string" ? sp.focus : undefined;
  const [hotels, vs, dests] = await Promise.all([hotelsForMap(), venues(), listDestinations()]);
  const points: MapPoint[] = [
    ...hotels.map((h) => ({ id: `h-${h.slug}`, lat: h.lat, lng: h.lng, kind: "hotel" as const, label: lang === "ar" && h.name_ar ? h.name_ar : h.name_en, sub: `${h.stars ?? "–"}★${h.is_demo ? ` · ${d.demo.badge}` : ""}`, href: `/${lang}/hotels/${h.slug}`, highlight: focus === h.slug })),
    ...vs.map((v) => ({ id: `v-${v.slug}`, lat: v.lat, lng: v.lng, kind: "venue" as const, label: lang === "ar" ? v.name_ar : v.name_en, href: `/${lang}/hotels?venue=${v.slug}&destination=${v.area}`, sub: d.events.hotelsNear, highlight: focus === v.slug })),
    ...dests.filter((x) => x.lat != null).map((x) => ({ id: `d-${x.slug}`, lat: x.lat!, lng: x.lng!, kind: "destination" as const, label: lang === "ar" ? x.name_ar : x.name_en, href: `/${lang}/explore/${x.slug}`, highlight: focus === x.slug })),
    ...AREAS.filter((a) => a.slug !== "doha").map((a) => ({ id: `a-${a.slug}`, lat: a.lat, lng: a.lng, kind: "area" as const, label: a[lang], href: `/${lang}/hotels?destination=${a.slug}` })),
  ];
  const f = points.find((p) => p.highlight);
  return (
    <>
      <PageHero eyebrow={d.nav.map} title={d.map.title} text={d.map.subtitle} />
      <section className="container-x py-8">
        <MapView points={points} center={f ? [f.lat, f.lng] : [25.32, 51.45]} zoom={f ? 13 : 10} className="h-[70vh] min-h-[480px]" attribution={d.map.attribution}
          legend={{ hotel: d.map.hotels, venue: d.map.venues, destination: d.map.destinations, area: d.map.areas }} layersLabel={d.map.title} />
      </section>
    </>
  );
}
