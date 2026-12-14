"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";

/** Favourites & trip planner – stored only in this browser (no registration required). */
export interface FavItem { type: "hotel" | "event" | "destination"; slug: string; title: string; href: string; note?: string }
const KEY = "nuzha_favourites_v1";
const listeners = new Set<() => void>();
let cache: FavItem[] | null = null;

function read(): FavItem[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}
function write(items: FavItem[]) {
  cache = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}
const EMPTY: FavItem[] = [];
function useFavs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
      window.addEventListener("storage", onStorage);
      return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
    },
    read,
    () => EMPTY,
  );
}

export function FavButton({ item, labels, className = "" }: { item: FavItem; labels: { add: string; remove: string }; className?: string }) {
  const favs = useFavs();
  const on = favs.some((f) => f.type === item.type && f.slug === item.slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? labels.remove : labels.add}
      title={on ? labels.remove : labels.add}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        write(on ? favs.filter((f) => !(f.type === item.type && f.slug === item.slug)) : [...favs, item]);
      }}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream/95 text-terracotta-600 shadow-sm ring-1 ring-line transition hover:scale-105 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
    </button>
  );
}

export function PlannerList({ labels }: { labels: { empty: string; remove: string; clear: string; hotel: string; event: string; destination: string; notBooking: string } }) {
  const favs = useFavs();
  if (!favs.length) return <p className="rounded-2xl border border-dashed border-line bg-cream p-8 text-center text-muted">{labels.empty}</p>;
  const groups: FavItem["type"][] = ["hotel", "event", "destination"];
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted">{labels.notBooking}</p>
      {groups.map((g) => {
        const items = favs.filter((f) => f.type === g);
        if (!items.length) return null;
        return (
          <section key={g}>
            <h2 className="mb-3 text-2xl text-date-700">{labels[g]}</h2>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-cream">
              {items.map((f) => (
                <li key={f.slug} className="flex items-center justify-between gap-4 px-4 py-3">
                  <Link href={f.href} className="font-medium text-date-700 hover:text-terracotta-600">{f.title}</Link>
                  <button type="button" className="text-xs font-semibold text-muted hover:text-red-700" onClick={() => write(favs.filter((x) => !(x.type === f.type && x.slug === f.slug)))}>{labels.remove}</button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <button type="button" className="btn-ghost" onClick={() => write([])}>{labels.clear}</button>
    </div>
  );
}
