import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang, type Dict, type Lang } from "@/lib/i18n";
import { eventCategories, listEvents, parseEventFilters, type EventFilters, type EventRow } from "@/lib/events/queries";
import { EVENT_GROUPS, GROUP_NAMES } from "@/lib/content/events";
import { AREAS } from "@/lib/content/areas";
import { EventCard } from "@/components/Cards";
import { AutoForm } from "@/components/AutoForm";
import { PageHero } from "@/components/ui";
import { fromQatar, qatarDate, qatarParts } from "@/lib/util/time";
import { formatDate, formatTime } from "@/lib/util/format";
import { JsonLd, pageMeta, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/events">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return pageMeta(ar ? "ar" : "en", "/events", ar ? "فعاليات في قطر اليوم وهذا الأسبوع" : "Events in Qatar today – upcoming events in Doha",
    ar ? "اكتشف الفعاليات القادمة في الدوحة وقطر: حفلات ورياضة ومهرجانات وأنشطة مجانية في نهاية الأسبوع." : "Upcoming events in Doha and across Qatar: concerts, sport, festivals and free things to do this weekend – verified against official sources.");
}

function qs(f: EventFilters, over: Partial<Record<keyof EventFilters, string | undefined>>) {
  const p = new URLSearchParams();
  const all = { when: f.when, from: f.from, to: f.to, group: f.group, category: f.category, area: f.area, price: f.price, family: f.family ? "1" : undefined, setting: f.setting, view: f.view, month: f.month, ...over };
  for (const [k, v] of Object.entries(all)) if (v && !(k === "when" && v === "upcoming") && !(k === "view" && v === "list")) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export default async function EventsPage({ params, searchParams }: PageProps<"/[lang]/events">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const f = parseEventFilters(await searchParams);
  if (f.view === "calendar" && !f.month) f.month = qatarDate().slice(0, 7);
  const [events, cats] = await Promise.all([listEvents(f), eventCategories()]);
  const base = `/${lang}/events`;
  const whenOpts = [["upcoming", d.events.anytime], ["today", d.events.today], ["tomorrow", d.events.tomorrow], ["weekend", d.events.weekend], ["week", d.events.week], ["month", d.events.month]] as const;

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", itemListElement: events.filter((e) => !e.is_demo).slice(0, 20).map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/${lang}/events/${e.slug}` })) }} />
      <PageHero eyebrow={d.nav.events} title={d.events.title} text={d.events.subtitle}>
        <nav className="mt-6 flex flex-wrap gap-2" aria-label={d.events.when}>
          {whenOpts.map(([k, label]) => (
            <Link key={k} href={`${base}${qs(f, { when: k, view: "list", month: undefined })}`} aria-current={f.when === k && f.view === "list" ? "page" : undefined}
              className={`chip px-4 py-2 text-sm ${f.when === k && f.view === "list" ? "border-terracotta-500 bg-terracotta-500 text-cream" : "hover:border-gold-400"}`}>{label}</Link>
          ))}
        </nav>
      </PageHero>
      <div className="container-x grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <aside id="filters" aria-label={d.hotels.filters} className="order-last scroll-mt-20 lg:order-none">
          <AutoForm action={base} className="card sticky top-20 space-y-4 p-5">
            <input type="hidden" name="view" value={f.view} />
            {f.month && <input type="hidden" name="month" value={f.month} />}
            <label className="block"><span className="label">{d.events.when}</span>
              <select name="when" defaultValue={f.when} className="field">
                {whenOpts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                <option value="custom">{d.events.custom}</option>
              </select>
            </label>
            {f.when === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                <label><span className="label">{d.events.from}</span><input type="date" name="from" defaultValue={f.from} className="field num" /></label>
                <label><span className="label">{d.events.to}</span><input type="date" name="to" defaultValue={f.to} className="field num" /></label>
              </div>
            )}
            <label className="block"><span className="label">{d.events.groups}</span>
              <select name="group" defaultValue={f.group ?? ""} className="field">
                <option value="">{d.events.all}</option>
                {EVENT_GROUPS.map((g) => <option key={g} value={g}>{GROUP_NAMES[g][lang]}</option>)}
              </select>
            </label>
            <label className="block"><span className="label">{d.events.category}</span>
              <select name="category" defaultValue={f.category ?? ""} className="field">
                <option value="">{d.events.all}</option>
                {cats.filter((c) => !f.group || c.group_code === f.group).map((c) => <option key={c.code} value={c.code}>{lang === "ar" ? c.name_ar : c.name_en}</option>)}
              </select>
            </label>
            <label className="block"><span className="label">{d.events.location}</span>
              <select name="area" defaultValue={f.area ?? ""} className="field">
                <option value="">{d.events.all}</option>
                {AREAS.filter((a) => a.slug !== "doha").map((a) => <option key={a.slug} value={a.slug}>{a[lang]}</option>)}
              </select>
            </label>
            <label className="block"><span className="label">{d.events.price}</span>
              <select name="price" defaultValue={f.price ?? ""} className="field">
                <option value="">{d.events.all}</option><option value="free">{d.events.free}</option><option value="paid">{d.events.paid}</option>
              </select>
            </label>
            <label className="block"><span className="label">{d.events.indoor} / {d.events.outdoor}</span>
              <select name="setting" defaultValue={f.setting ?? ""} className="field">
                <option value="">{d.events.all}</option><option value="indoor">{d.events.indoor}</option><option value="outdoor">{d.events.outdoor}</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="family" value="1" defaultChecked={f.family} className="h-4 w-4 accent-terracotta-500" />{d.events.familyFriendly}</label>
            <noscript><button className="btn-primary w-full">{d.hotels.apply}</button></noscript>
          </AutoForm>
        </aside>
        <div>
          <a href="#filters" className="btn-ghost mb-4 inline-flex lg:hidden">{d.hotels.filters} ↓</a>
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="text-sm text-muted"><span className="num">{events.length}</span></p>
            <div className="inline-flex rounded-full border border-line bg-cream p-1 text-sm" role="tablist">
              <Link role="tab" aria-selected={f.view === "list"} href={`${base}${qs(f, { view: "list", month: undefined })}`} className={`rounded-full px-4 py-1.5 ${f.view === "list" ? "bg-date-700 text-cream" : "text-date-700"}`}>{d.events.list}</Link>
              <Link role="tab" aria-selected={f.view === "calendar"} href={`${base}${qs(f, { view: "calendar", when: "upcoming", month: f.month ?? qatarDate().slice(0, 7) })}`} className={`rounded-full px-4 py-1.5 ${f.view === "calendar" ? "bg-date-700 text-cream" : "text-date-700"}`}>{d.events.calendar}</Link>
            </div>
          </div>
          {f.view === "calendar" ? <Calendar events={events} f={f} lang={lang} d={d} base={base} /> : events.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{events.map((e) => <EventCard key={e.id} e={e} lang={lang} d={d} />)}</div>
          ) : <p className="card p-8 text-center text-muted">{d.events.noEvents}</p>}
        </div>
      </div>
    </>
  );
}

function Calendar({ events, f, lang, base }: { events: EventRow[]; f: EventFilters; lang: Lang; d: Dict; base: string }) {
  const [y, m] = f.month!.split("-").map(Number);
  const first = fromQatar(y, m - 1, 1);
  const startDow = qatarParts(first).dow; // 0 = Sunday (Qatar week starts Sunday)
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(startDow).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  const today = qatarDate();
  const weekdays = Array.from({ length: 7 }, (_, i) => formatDate(new Date(Date.UTC(2026, 10, 1 + i, 12)), lang, { weekday: "short", day: undefined, month: undefined, year: undefined }));
  const onDay = (day: number) => {
    const iso = `${f.month}-${String(day).padStart(2, "0")}`;
    return events.filter((e) => qatarDate(new Date(e.start_at)) <= iso && qatarDate(new Date(e.end_at ?? e.start_at)) >= iso);
  };
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <Link href={`${base}?view=calendar&month=${prev}`} className="btn-ghost px-3 py-1.5" aria-label="Previous month">‹</Link>
        <h2 className="text-2xl text-date-700">{formatDate(first, lang, { day: undefined, month: "long", year: "numeric" })}</h2>
        <Link href={`${base}?view=calendar&month=${next}`} className="btn-ghost px-3 py-1.5" aria-label="Next month">›</Link>
      </div>
      <div className="grid grid-cols-7 border-b border-line bg-sand-50 text-center text-xs font-semibold text-muted">{weekdays.map((w) => <div key={w} className="py-2">{w}</div>)}</div>
      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          const list = day ? onDay(day) : [];
          const iso = day ? `${f.month}-${String(day).padStart(2, "0")}` : "";
          return (
            <div key={i} className={`min-h-28 border-b border-e border-line p-1.5 text-xs ${!day ? "bg-sand-50/60" : ""} ${iso === today ? "bg-gold-300/15" : ""}`}>
              {day && <p className={`num mb-1 font-semibold ${iso === today ? "text-terracotta-600" : "text-date-700"}`}>{day}</p>}
              <ul className="space-y-1">
                {list.slice(0, 3).map((e) => (
                  <li key={e.id}><Link href={`/${lang}/events/${e.slug}`} className={`block truncate rounded px-1.5 py-0.5 ${e.status === "cancelled" ? "bg-red-50 text-red-800 line-through" : e.status === "completed" ? "bg-stone-100 text-stone-500" : "bg-sand-100 text-date-700 hover:bg-sand-200"}`} title={`${lang === "ar" && e.title_ar ? e.title_ar : e.title_en}${e.all_day ? "" : ` · ${formatTime(e.start_at, lang)}`}`}>{lang === "ar" && e.title_ar ? e.title_ar : e.title_en}</Link></li>
                ))}
                {list.length > 3 && <li className="px-1.5 text-muted">+{list.length - 3}</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
