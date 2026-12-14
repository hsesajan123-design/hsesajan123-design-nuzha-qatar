import Link from "next/link";
import { Suspense } from "react";
import type { Dict, Lang } from "@/lib/i18n";
import { Logo } from "./Logo";
import { LangSwitch, MobileNav } from "./HeaderClient";

export function navItems(lang: Lang, d: Dict) {
  return [
    { href: `/${lang}`, label: d.nav.home },
    { href: `/${lang}/hotels`, label: d.nav.hotels },
    { href: `/${lang}/events`, label: d.nav.events },
    { href: `/${lang}/explore`, label: d.nav.explore },
    { href: `/${lang}/getaways`, label: d.nav.getaways },
    { href: `/${lang}/about`, label: d.nav.about },
  ];
}

export function Header({ lang, d }: { lang: Lang; d: Dict }) {
  const items = navItems(lang, d);
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ivory/90 backdrop-blur supports-[backdrop-filter]:bg-ivory/75">
      <div className="container-x flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href={`/${lang}`} className="shrink-0" aria-label={d.nav.home}>
          <Logo lang={lang} />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {items.slice(1).map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="rounded-full px-3 py-2 text-sm font-medium text-date-700 transition hover:bg-sand-100 hover:text-terracotta-600">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
          <Link href={`/${lang}/search`} className="hidden rounded-full p-2 sm:inline-flex text-date-700 hover:bg-sand-100" aria-label={d.nav.search} title={d.nav.search}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </Link>
          <Link href={`/${lang}/favourites`} className="hidden rounded-full p-2 sm:inline-flex text-date-700 hover:bg-sand-100" aria-label={d.nav.favourites} title={d.nav.favourites}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
          </Link>
          <Link href={`/${lang}/map`} className="hidden rounded-full p-2 text-date-700 hover:bg-sand-100 sm:inline-flex" aria-label={d.nav.map} title={d.nav.map}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" /></svg>
          </Link>
          <Suspense fallback={<Link href={lang === "en" ? "/ar" : "/en"} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-date-700">{d.nav.language}</Link>}>
            <LangSwitch lang={lang} label={d.nav.language} aria={d.nav.languageLabel} />
          </Suspense>
          <MobileNav items={items.concat([{ href: `/${lang}/map`, label: d.nav.map }, { href: `/${lang}/favourites`, label: d.nav.favourites }, { href: `/${lang}/search`, label: d.nav.search }])} labels={{ menu: d.nav.menu, close: d.nav.close }} />
        </div>
      </div>
    </header>
  );
}
