import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { listDestinations, tourismCategories } from "@/lib/content/queries";
import { DestinationCard } from "@/components/Cards";
import { PageHero, SectionHeading } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/explore">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return pageMeta(ar ? "ar" : "en", "/explore", ar ? "اكتشف قطر – السياحة والوجهات" : "Qatar tourism – things to do in Qatar",
    ar ? "سوق واقف، اللؤلؤة، كتارا، المتاحف، الصحراء والشواطئ – دليل نُزهة لوجهات قطر." : "Souq Waqif, The Pearl, Katara, world-class museums, desert and beaches – NUZHA's guide to Qatar's best destinations.");
}

export default async function ExplorePage({ params }: PageProps<"/[lang]/explore">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const [dest, cats] = await Promise.all([listDestinations(), tourismCategories()]);
  return (
    <>
      <PageHero eyebrow={d.nav.explore} title={d.explore.title} text={d.explore.subtitle} />
      <section className="container-x py-12">
        <SectionHeading title={d.explore.collections} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cats.map((c) => (
            <Link key={c.code} href={`/${lang}/explore/collections/${c.code}`} className="card p-5 transition hover:border-gold-400 hover:shadow-[var(--shadow-lift)]">
              <h3 className="text-xl font-semibold text-date-700">{lang === "ar" ? c.name_ar : c.name_en}</h3>
              <p className="mt-1 text-sm text-muted">{lang === "ar" ? c.description_ar : c.description_en}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="container-x pb-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{dest.map((x) => <DestinationCard key={x.slug} x={x} lang={lang} d={d} />)}</div>
      </section>
    </>
  );
}
