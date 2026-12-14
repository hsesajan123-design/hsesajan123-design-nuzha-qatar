import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/i18n";
import { LEGAL } from "@/lib/content/legal";
import { PageHero } from "@/components/ui";
import { pageMeta } from "@/lib/site";

export function generateStaticParams() {
  return Object.keys(LEGAL).flatMap((doc) => ["en", "ar"].map((lang) => ({ lang, doc })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/legal/[doc]">): Promise<Metadata> {
  const { lang, doc } = await params;
  const x = LEGAL[doc];
  if (!x || !isLang(lang)) return {};
  return pageMeta(lang, `/legal/${doc}`, x.title[lang], x.sections[0].p[lang].slice(0, 155));
}

export default async function LegalPage({ params }: PageProps<"/[lang]/legal/[doc]">) {
  const { lang, doc } = await params;
  if (!isLang(lang)) notFound();
  const x = LEGAL[doc];
  if (!x) notFound();
  return (
    <>
      <PageHero title={x.title[lang]} />
      <div className="container-x max-w-3xl space-y-8 py-12">
        {x.sections.map((s) => (
          <section key={s.h.en}><h2 className="mb-2 text-2xl font-semibold text-date-700">{s.h[lang]}</h2><p className="leading-relaxed text-date-700">{s.p[lang]}</p></section>
        ))}
        <p className="text-sm text-muted">{lang === "ar" ? "آخر تحديث: ديسمبر 2026" : "Last updated: December 2026"}</p>
      </div>
    </>
  );
}
