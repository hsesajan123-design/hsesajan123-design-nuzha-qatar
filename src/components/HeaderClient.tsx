"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function LangSwitch({ lang, label, aria }: { lang: "en" | "ar"; label: string; aria: string }) {
  const pathname = usePathname() ?? `/${lang}`;
  const search = useSearchParams();
  const other = lang === "en" ? "ar" : "en";
  const href = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${other}`) + (search?.toString() ? `?${search}` : "");
  return (
    <Link href={href} hrefLang={other} aria-label={aria} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-date-700 hover:border-gold-400 hover:bg-sand-50" onClick={() => { document.cookie = `nuzha_lang=${other};path=/;max-age=31536000;samesite=lax`; }}>
      {label}
    </Link>
  );
}

export function MobileNav({ items, labels }: { items: { href: string; label: string }[]; labels: { menu: string; close: string } }) {
  const pathname = usePathname();
  // The menu stays open only on the page where it was opened, so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt !== null && openAt === pathname;
  const setOpen = (fn: (o: boolean) => boolean) => setOpenAt(fn(open) ? pathname : null);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" className="rounded-full p-2 text-date-700 hover:bg-sand-100" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? labels.close : labels.menu} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
      </button>
      {open && (
        <nav id="mobile-nav" className="fixed inset-x-0 top-16 bottom-0 z-50 overflow-y-auto border-t border-line bg-ivory px-6 py-6">
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="block rounded-xl px-4 py-3 font-display text-2xl text-date-700 hover:bg-sand-100">{i.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
