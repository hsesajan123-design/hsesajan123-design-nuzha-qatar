"use client";
import { useState } from "react";

export interface SearchPanelProps {
  lang: "en" | "ar";
  labels: { destination: string; checkIn: string; checkOut: string; adults: string; children: string; rooms: string; submit: string; invalidDates: string };
  areas: { slug: string; name: string }[];
  initial: { destination: string; checkIn: string; checkOut: string; adults: number; children: number; rooms: number };
  today: string;
  variant?: "hero" | "bar";
  hidden?: Record<string, string>;
  action?: string;
}

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Hotel search. A plain GET form, so it works without JavaScript; JS adds date validation. */
export function SearchPanel({ lang, labels, areas, initial, today, variant = "hero", hidden = {}, action }: SearchPanelProps) {
  const [checkIn, setCheckIn] = useState(initial.checkIn);
  const [checkOut, setCheckOut] = useState(initial.checkOut);
  const [adults, setAdults] = useState(initial.adults);
  const [rooms, setRooms] = useState(initial.rooms);
  const invalid = checkOut <= checkIn;
  const hero = variant === "hero";
  return (
    <form
      action={action ?? `/${lang}/hotels`}
      method="get"
      role="search"
      onSubmit={(e) => { if (invalid) e.preventDefault(); }}
      className={hero ? "card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_0.7fr_auto] lg:items-end lg:p-5" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_0.7fr_auto] lg:items-end"}
    >
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="sm:col-span-2 lg:col-span-1">
        <span className="label">{labels.destination}</span>
        <select name="destination" defaultValue={initial.destination} className="field">
          {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
        </select>
      </label>
      <label>
        <span className="label">{labels.checkIn}</span>
        <input type="date" name="checkin" required min={today} value={checkIn} className="field num" onChange={(e) => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1)); }} />
      </label>
      <label>
        <span className="label">{labels.checkOut}</span>
        <input type="date" name="checkout" required min={addDays(checkIn, 1)} value={checkOut} aria-invalid={invalid} className="field num" onChange={(e) => setCheckOut(e.target.value)} />
      </label>
      <label>
        <span className="label">{labels.adults}</span>
        <select name="adults" value={adults} onChange={(e) => { const n = Number(e.target.value); setAdults(n); if (rooms > n) setRooms(n); }} className="field num">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label>
        <span className="label">{labels.children}</span>
        <select name="children" defaultValue={initial.children} className="field num">
          {Array.from({ length: 7 }, (_, i) => i).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label>
        <span className="label">{labels.rooms}</span>
        <select name="rooms" value={rooms} onChange={(e) => setRooms(Number(e.target.value))} className="field num">
          {Array.from({ length: Math.min(adults, 8) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button type="submit" className="btn-primary h-[42px] sm:col-span-2 lg:col-span-1" disabled={invalid}>{labels.submit}</button>
      {invalid && <p className="text-sm text-red-700 sm:col-span-2 lg:col-span-7" role="alert">{labels.invalidDates}</p>}
    </form>
  );
}
