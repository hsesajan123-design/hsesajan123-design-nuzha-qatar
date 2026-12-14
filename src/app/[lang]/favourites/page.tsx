import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { PlannerList } from "@/components/Favourites";
import { PageHero } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/favourites">): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ar" ? "مخطط رحلتي" : "My trip planner", robots: { index: false } };
}

export default async function FavouritesPage({ params }: PageProps<"/[lang]/favourites">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      <PageHero eyebrow={d.fav.title} title={d.getaways.planner} text={d.getaways.plannerText} />
      <section className="container-x max-w-3xl py-10">
        <PlannerList labels={{ empty: d.getaways.empty, remove: d.getaways.remove, clear: d.getaways.clearPlan, hotel: d.nav.hotels, event: d.nav.events, destination: d.nav.explore, notBooking: d.getaways.notBooking }} />
      </section>
    </>
  );
}
