import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDict, isLang } from "@/lib/i18n";
import { parseSmartQuery } from "@/lib/search/parse";
import { PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return { ...pageMeta(ar ? "ar" : "en", "/search", ar ? "البحث الذكي" : "Smart search", ar ? "ابحث عن الفنادق والفعاليات بلغة طبيعية." : "Search hotels and events in plain language."), robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 200);
  if (q) {
    const r = parseSmartQuery(q);
    const p = new URLSearchParams(r.params);
    redirect(`/${lang}${r.path}${p.toString() ? `?${p}` : ""}`);
  }
  return (
    <>
      <PageHero eyebrow={d.search.smartTitle} title={d.search.smartTitle} text={d.search.smartHint}>
        <form action={`/${lang}/search`} method="get" role="search" className="mt-6 flex max-w-2xl gap-2">
          <label className="sr-only" htmlFor="q">{d.search.smartTitle}</label>
          <input id="q" name="q" required maxLength={200} placeholder={d.search.smartPlaceholder} className="field flex-1 py-3 text-base" autoFocus />
          <button className="btn-primary">{d.nav.search}</button>
        </form>
      </PageHero>
      <section className="container-x py-10">
        <ul className="flex flex-wrap gap-2">
          {d.search.examples.map((ex) => (
            <li key={ex}><Link href={`/${lang}/search?q=${encodeURIComponent(ex)}`} className="chip px-4 py-2 text-sm hover:border-gold-400">{ex}</Link></li>
          ))}
        </ul>
      </section>
    </>
  );
}
