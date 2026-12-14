import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import { Logo } from "./Logo";

export function Footer({ lang, d }: { lang: Lang; d: Dict }) {
  const year = new Date().getFullYear();
  const col = (title: string, links: [string, string][]) => (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <ul className="space-y-2 text-sm">
        {links.map(([href, label]) => (
          <li key={href}><Link href={href} className="text-sand-200 hover:text-cream">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="mt-24 bg-date-900 text-sand-200">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="space-y-4">
          <div className="inline-block rounded-xl bg-ivory px-3 py-2"><Logo lang={lang} /></div>
          <p className="font-display text-xl text-cream">{d.brand.tagline}</p>
          <p className="text-sm text-sand-300" lang={lang === "en" ? "ar" : "en"}>{d.brand.taglineAlt}</p>
        </div>
        {col(d.nav.hotels, [[`/${lang}/hotels`, d.hotels.title], [`/${lang}/hotels/near/lusail-stadium`, lang === "ar" ? "فنادق قرب استاد لوسيل" : "Hotels near Lusail Stadium"], [`/${lang}/hotels/near/katara`, lang === "ar" ? "فنادق قرب كتارا" : "Hotels near Katara"], [`/${lang}/getaways`, d.nav.getaways]])}
        {col(d.nav.explore, [[`/${lang}/events`, d.nav.events], [`/${lang}/explore`, d.nav.explore], [`/${lang}/explore/collections/free`, d.home.free], [`/${lang}/map`, d.nav.map]])}
        {col(d.nav.about, [[`/${lang}/about`, d.nav.about], [`/${lang}/legal/privacy`, d.legal.privacy], [`/${lang}/legal/terms`, d.legal.terms], [`/${lang}/legal/affiliate-disclosure`, d.legal.affiliate], [`/${lang}/legal/data-sources`, d.legal.dataSources]])}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-sand-300 md:flex-row md:items-center md:justify-between">
          <p>© <span className="num">{year}</span> NUZHA QATAR – نُزْهَة قطر. {d.footer.rights}</p>
          <p>{d.footer.disclosure} {d.footer.times}</p>
        </div>
      </div>
    </footer>
  );
}
