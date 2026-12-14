import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { GETAWAYS } from "@/lib/content/getaways";
import { Artwork } from "@/components/Artwork";
import { PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/getaways">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return pageMeta(ar ? "ar" : "en", "/getaways", ar ? "عطلات نهاية الأسبوع في قطر" : "Weekend getaways in Qatar – things to do this weekend",
    ar ? "أفكار لعطلة نهاية الأسبوع في قطر: الدوحة، الصحراء، الشواطئ، العائلة والرومانسية." : "Ideas for a weekend in Qatar: Doha city breaks, desert escapes, beach stays, family weekends and romantic getaways.");
}

export default async function GetawaysPage({ params }: PageProps<"/[lang]/getaways">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      <PageHero eyebrow={d.nav.getaways} title={d.getaways.title} text={d.getaways.subtitle}>
        <Link href={`/${lang}/favourites`} className="btn-ghost mt-6">{d.getaways.planner} →</Link>
      </PageHero>
      <section className="container-x grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {GETAWAYS.map((g) => (
          <Link key={g.slug} href={`/${lang}/getaways/${g.slug}`} className="card overflow-hidden transition hover:shadow-[var(--shadow-lift)]">
            <Artwork kind={g.art} className="aspect-[16/10] w-full" />
            <div className="p-5">
              <h2 className="text-2xl font-semibold text-date-700">{lang === "ar" ? g.ar : g.en}</h2>
              <p className="mt-1 text-sm text-muted">{lang === "ar" ? g.introAr : g.introEn}</p>
            </div>
          </Link>
        ))}
      </section>
    </>
  );
}
