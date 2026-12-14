import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { listDestinations, tourismCategories } from "@/lib/content/queries";
import { listEvents } from "@/lib/events/queries";
import { DestinationCard, EventCard } from "@/components/Cards";
import { PageHero, SectionHeading } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/explore/collections/[code]">): Promise<Metadata> {
  const { lang, code } = await params;
  const c = (await tourismCategories()).find((x) => x.code === code);
  if (!c || !isLang(lang)) return {};
  return pageMeta(lang, `/explore/collections/${code}`, lang === "ar" ? c.name_ar : c.name_en, lang === "ar" ? c.description_ar : c.description_en);
}

export default async function CollectionPage({ params }: PageProps<"/[lang]/explore/collections/[code]">) {
  const { lang, code } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const c = (await tourismCategories()).find((x) => x.code === code);
  if (!c) notFound();
  const dest = await listDestinations(code);
  const events = code === "free" ? await listEvents({ when: "month", price: "free", family: false, view: "list" }) : code === "family" ? await listEvents({ when: "month", family: true, view: "list" }) : [];
  return (
    <>
      <PageHero eyebrow={d.explore.collections} title={lang === "ar" ? c.name_ar : c.name_en} text={lang === "ar" ? c.description_ar : c.description_en} />
      <section className="container-x py-12">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{dest.map((x) => <DestinationCard key={x.slug} x={x} lang={lang} d={d} />)}</div>
        <p className="mt-6 text-sm text-muted">{d.explore.checkOfficial}</p>
      </section>
      {events.length > 0 && (
        <section className="container-x pb-8">
          <SectionHeading title={d.nav.events} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.slice(0, 6).map((e) => <EventCard key={e.id} e={e} lang={lang} d={d} />)}</div>
        </section>
      )}
    </>
  );
}
