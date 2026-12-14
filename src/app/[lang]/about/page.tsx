import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { Artwork } from "@/components/Artwork";
import { PageHero } from "@/components/ui";
import { JsonLd, pageMeta, SITE_URL } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  const d = getDict(isLang(lang) ? lang : "en");
  return pageMeta(isLang(lang) ? lang : "en", "/about", d.about.title, d.about.lead);
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", name: "NUZHA QATAR", alternateName: "نُزهة قطر", url: SITE_URL, slogan: "Discover. Compare. Escape.", areaServed: "QA" }} />
      <PageHero eyebrow={d.brand.tagline} title={d.about.title} text={d.about.lead} />
      <div className="container-x grid gap-10 py-12 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.about.howTitle}</h2>
          <ul className="space-y-3">{d.about.how.map((x) => <li key={x} className="flex gap-3 text-date-700"><span className="mt-1 text-gold-500">◆</span>{x}</li>)}</ul>
          <div className="mt-8 flex flex-wrap gap-2">
            {(["privacy", "terms", "affiliate-disclosure", "data-sources"] as const).map((k) => (
              <Link key={k} href={`/${lang}/legal/${k}`} className="chip px-4 py-2 text-sm hover:border-gold-400">{{ privacy: d.legal.privacy, terms: d.legal.terms, "affiliate-disclosure": d.legal.affiliate, "data-sources": d.legal.dataSources }[k]}</Link>
            ))}
          </div>
        </section>
        <Artwork kind="desert" className="aspect-[4/3] w-full rounded-2xl" />
      </div>
    </>
  );
}
