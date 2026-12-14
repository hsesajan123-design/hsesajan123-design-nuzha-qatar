"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { createSession, destroySession, requireAdmin } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";
import { runHotelSync } from "@/lib/sync/hotels";
import { runEventSync } from "@/lib/sync/events";
import { slugify } from "@/lib/util/format";
import { logJob } from "@/lib/sync/common";

const A = "/en/admin";
const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").trim().slice(0, max);
const optStr = (f: FormData, k: string, max = 2000) => str(f, k, max) || null;
const num = (f: FormData, k: string) => { const v = str(f, k); return v === "" || Number.isNaN(Number(v)) ? null : Number(v); };
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "1" || f.get(k) === "true";
const triBool = (f: FormData, k: string) => { const v = str(f, k); return v === "yes" ? true : v === "no" ? false : null; };
const url = (f: FormData, k: string) => { const v = str(f, k, 1000); if (!v) return null; try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; } };
const uuid = (v: string) => (/^[0-9a-f-]{36}$/i.test(v) ? v : (() => { throw new Error("Invalid id"); })());

// ───────── Auth ─────────
export async function login(_: unknown, form: FormData) {
  const ip = clientIp(await headers());
  const email = str(form, "email", 200).toLowerCase();
  if (!rateLimit(`login:${ip}`, 5, 15 * 60_000)) return { error: "Too many attempts. Try again in 15 minutes.", email };
  const password = str(form, "password", 200);
  const db = await getDb();
  const [u] = await db.query<{ id: string; email: string; name: string; role: "owner" | "editor" | "viewer"; password_hash: string }>(
    `select id, email, name, role, password_hash from admin_users where email = $1 and active`, [email]);
  // Always run a hash comparison to keep timing similar for unknown emails.
  const ok = await verifyPassword(password, u?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");
  if (!u || !ok) return { error: "Email or password is incorrect.", email };
  await db.query(`update admin_users set last_login_at = now() where id = $1`, [u.id]);
  await createSession(u);
  redirect(A);
}

export async function logout() {
  await destroySession();
  redirect(`${A}/login`);
}

// ───────── Sync controls (manual runs never block the 00:00 / 12:00 schedule) ─────────
export async function runHotelSyncNow(form: FormData) {
  const u = await requireAdmin("editor");
  const providerId = optStr(form, "provider", 40);
  const db = await getDb();
  const r = await runHotelSync(db, { trigger: form.get("retry") ? "retry" : "manual", initiatedBy: u.email, providerIds: providerId ? [providerId] : undefined });
  revalidatePath(A, "layout");
  redirect(`${A}?msg=${encodeURIComponent(`Hotel sync: ${r.status}${r.reason ? ` – ${r.reason}` : ""}`)}`);
}

export async function retryFailedHotelProviders() {
  const u = await requireAdmin("editor");
  const db = await getDb();
  const failed = await db.query<{ provider_id: string }>(
    `select distinct provider_id from hotel_sync_provider_results where status = 'failed' and run_id = (select id from hotel_sync_runs where status <> 'running' order by started_at desc limit 1)`);
  if (!failed.length) redirect(`${A}?msg=${encodeURIComponent("No failed providers in the last run")}`);
  const r = await runHotelSync(db, { trigger: "retry", initiatedBy: u.email, providerIds: failed.map((f) => f.provider_id) });
  revalidatePath(A, "layout");
  redirect(`${A}?msg=${encodeURIComponent(`Retry: ${r.status}`)}`);
}

export async function runEventSyncNow(form: FormData) {
  const u = await requireAdmin("editor");
  const sourceId = optStr(form, "source", 40);
  const db = await getDb();
  const r = await runEventSync(db, { trigger: "manual", initiatedBy: u.email, sourceIds: sourceId ? [uuid(sourceId)] : undefined, force: true });
  revalidatePath(A, "layout");
  redirect(`${A}/events?msg=${encodeURIComponent(`Event sync: ${r.status}`)}`);
}

export async function markNotificationsRead() {
  await requireAdmin("viewer");
  const db = await getDb();
  await db.query(`update admin_notifications set read_at = now() where read_at is null`);
  revalidatePath(A, "layout");
}

// ───────── Providers ─────────
export async function toggleProvider(form: FormData) {
  const u = await requireAdmin("owner");
  const id = str(form, "id", 40);
  const db = await getDb();
  await db.query(`update hotel_providers set enabled = not enabled, updated_at = now() where id = $1`, [id]);
  await logJob(db, "admin", null, "info", `${u.email} toggled provider ${id}`);
  revalidatePath(`${A}/providers`);
}

// ───────── Hotels ─────────
export async function saveHotel(form: FormData) {
  await requireAdmin("editor");
  const id = uuid(str(form, "id"));
  const images = str(form, "images", 5000).split("\n").map((l) => l.trim()).filter(Boolean).flatMap((l) => {
    const [u, credit] = l.split("|").map((s) => s.trim());
    try { return new URL(u).protocol === "https:" ? [{ url: u, credit: credit || undefined }] : []; } catch { return []; }
  });
  const cats = form.getAll("categories").map(String).filter((c) => ["budget", "luxury", "family", "beachfront", "romantic", "business"].includes(c));
  const db = await getDb();
  await db.query(
    `update hotels set name_ar = $2, description_en = $3, description_ar = $4, address_ar = $5, categories = $6, is_sponsored = $7, status = $8,
       images = case when $9::jsonb = '[]'::jsonb then images else $9::jsonb end, child_policy_ar = $10, extra_bed_policy_ar = $11, updated_at = now() where id = $1`,
    [id, str(form, "name_ar", 200), str(form, "description_en", 4000), str(form, "description_ar", 4000), str(form, "address_ar", 300), cats, bool(form, "is_sponsored"),
      str(form, "status") === "hidden" ? "hidden" : "active", JSON.stringify(images), optStr(form, "child_policy_ar", 500), optStr(form, "extra_bed_policy_ar", 500)],
  );
  revalidatePath(`${A}/hotels`);
  redirect(`${A}/hotels?msg=Saved`);
}

// ───────── Events ─────────
async function eventFields(form: FormData) {
  const start = str(form, "start_at");
  const end = str(form, "end_at");
  const startAt = start ? new Date(`${start}:00+03:00`) : null;
  if (!startAt || Number.isNaN(startAt.getTime())) throw new Error("Start date/time is required");
  const endAt = end ? new Date(`${end}:00+03:00`) : null;
  const db = await getDb();
  const venueId = optStr(form, "venue_id", 40);
  const venue = venueId ? (await db.query<{ area: string }>(`select area from event_venues where id = $1`, [uuid(venueId)]))[0] : undefined;
  return {
    title_en: str(form, "title_en", 200), title_ar: str(form, "title_ar", 200), description_en: str(form, "description_en", 4000), description_ar: str(form, "description_ar", 4000),
    category_code: str(form, "category_code", 40), venue_id: venueId, venue_text: optStr(form, "venue_text", 200), area: venue?.area ?? optStr(form, "area", 40),
    start_at: startAt.toISOString(), end_at: endAt && !Number.isNaN(endAt.getTime()) ? endAt.toISOString() : null, all_day: bool(form, "all_day"), timing_text: optStr(form, "timing_text", 100),
    price_min: num(form, "price_min"), price_max: num(form, "price_max"), is_free: triBool(form, "is_free"), ticket_url: url(form, "ticket_url"), official_url: url(form, "official_url"),
    image_url: url(form, "image_url"), family_friendly: triBool(form, "family_friendly"), indoor: triBool(form, "indoor"),
    status: ["scheduled", "postponed", "cancelled", "completed"].includes(str(form, "status")) ? str(form, "status") : "scheduled",
    verification: str(form, "verification") === "verified" ? "verified" : "unverified", is_sponsored: bool(form, "is_sponsored"),
  };
}

export async function saveEvent(form: FormData) {
  const u = await requireAdmin("editor");
  const f = await eventFields(form);
  if (!f.title_en) throw new Error("Title is required");
  const db = await getDb();
  const id = optStr(form, "id", 40);
  const cols = Object.keys(f);
  const vals = Object.values(f);
  if (id) {
    await db.query(`update events set ${cols.map((c, i) => `${c} = $${i + 2}`).join(", ")}, needs_review_reason = null, last_verified_at = case when $${cols.length + 2} then now() else last_verified_at end, last_checked_at = now(), updated_at = now() where id = $1`,
      [uuid(id), ...vals, f.verification === "verified"]);
  } else {
    const src = await db.query<{ id: string }>(`select id from event_sources where slug = 'nuzha-editorial'`);
    const slug = `${slugify(f.title_en)}-${f.start_at.slice(0, 10)}`;
    await db.query(`insert into events (slug, source_id, review_status, last_checked_at, last_verified_at, ${cols.join(", ")}) values ($1, $2, 'approved', now(), ${f.verification === "verified" ? "now()" : "null"}, ${cols.map((_, i) => `$${i + 3}`).join(", ")})`,
      [slug, src[0]?.id ?? null, ...vals]);
  }
  await logJob(db, "admin", null, "info", `${u.email} saved event "${f.title_en}"`);
  revalidatePath(`${A}/events`);
  redirect(`${A}/events?msg=Saved`);
}

export async function reviewEvent(form: FormData) {
  const u = await requireAdmin("editor");
  const id = uuid(str(form, "id"));
  const action = str(form, "action", 20);
  const db = await getDb();
  const sets: Record<string, string> = {
    approve: `review_status = 'approved', needs_review_reason = null`,
    reject: `review_status = 'rejected'`,
    cancel: `status = 'cancelled', needs_review_reason = null`,
    postpone: `status = 'postponed'`,
    reinstate: `status = 'scheduled', needs_review_reason = null`,
    verify: `verification = 'verified', last_verified_at = now(), needs_review_reason = null`,
    clear: `needs_review_reason = null`,
  };
  if (!sets[action]) throw new Error("Unknown action");
  await db.query(`update events set ${sets[action]}, updated_at = now() where id = $1`, [id]);
  await logJob(db, "admin", null, "info", `${u.email}: ${action} event ${id}`);
  revalidatePath(`${A}/events`);
}

// ───────── Event sources ─────────
export async function saveSource(form: FormData) {
  await requireAdmin("editor");
  const id = optStr(form, "id", 40);
  const kind = ["ics", "rss", "json", "manual"].includes(str(form, "kind")) ? str(form, "kind") : "manual";
  const vals = [str(form, "name", 120), kind, url(form, "url"), url(form, "website"), bool(form, "trusted"), bool(form, "auto_approve"), bool(form, "enabled"), Math.max(1, Math.min(168, num(form, "refresh_hours") ?? 24)), optStr(form, "notes", 500)];
  const db = await getDb();
  if (id) {
    await db.query(`update event_sources set name = $2, kind = $3, url = $4, website = $5, trusted = $6, auto_approve = $7, enabled = $8, refresh_hours = $9, notes = $10, updated_at = now() where id = $1`, [uuid(id), ...vals]);
  } else {
    await db.query(`insert into event_sources (slug, name, kind, url, website, trusted, auto_approve, enabled, refresh_hours, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [slugify(vals[0] as string) || `source-${Date.now()}`, ...vals]);
  }
  revalidatePath(`${A}/sources`);
  redirect(`${A}/sources?msg=Saved`);
}

// ───────── Destinations ─────────
export async function saveDestination(form: FormData) {
  await requireAdmin("editor");
  const id = optStr(form, "id", 40);
  const lines = (k: string) => str(form, k, 3000).split("\n").map((s) => s.trim()).filter(Boolean);
  const name = str(form, "name_en", 120);
  if (!name) throw new Error("Name is required");
  const vals = [name, str(form, "name_ar", 120), str(form, "summary_en", 400), str(form, "summary_ar", 400), str(form, "description_en", 4000), str(form, "description_ar", 4000),
    str(form, "area", 40) || "doha", num(form, "lat"), num(form, "lng"), lines("attractions_en"), lines("attractions_ar"), lines("experiences_en"), lines("experiences_ar"),
    optStr(form, "duration_en", 80), optStr(form, "duration_ar", 80), url(form, "official_url"), url(form, "image_url") ?? (str(form, "image_url").startsWith("art:") ? str(form, "image_url", 30) : null),
    optStr(form, "image_credit", 200), triBool(form, "is_free"), bool(form, "featured")];
  const db = await getDb();
  let destId = id ? uuid(id) : null;
  const cols = "name_en, name_ar, summary_en, summary_ar, description_en, description_ar, area, lat, lng, attractions_en, attractions_ar, experiences_en, experiences_ar, duration_en, duration_ar, official_url, image_url, image_credit, is_free, featured";
  if (destId) {
    await db.query(`update destinations set ${cols.split(", ").map((c, i) => `${c} = $${i + 2}`).join(", ")}, updated_at = now() where id = $1`, [destId, ...vals]);
  } else {
    const r = await db.query<{ id: string }>(`insert into destinations (slug, ${cols}) values ($1, ${vals.map((_, i) => `$${i + 2}`).join(", ")}) returning id`, [slugify(name), ...vals]);
    destId = r[0].id;
  }
  await db.query(`delete from destination_categories where destination_id = $1`, [destId]);
  for (const c of form.getAll("categories").map(String)) await db.query(`insert into destination_categories values ($1,$2) on conflict do nothing`, [destId, c]);
  revalidatePath(`${A}/destinations`);
  redirect(`${A}/destinations?msg=Saved`);
}

// ───────── Users ─────────
export async function saveUser(form: FormData) {
  await requireAdmin("owner");
  const email = str(form, "email", 200).toLowerCase();
  const role = ["owner", "editor", "viewer"].includes(str(form, "role")) ? str(form, "role") : "viewer";
  const password = str(form, "password", 200);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Valid email required");
  const db = await getDb();
  if (password) {
    if (password.length < 12) throw new Error("Password must be at least 12 characters");
    await db.query(`insert into admin_users (email, name, password_hash, role) values ($1,$2,$3,$4) on conflict (email) do update set password_hash = excluded.password_hash, role = excluded.role, name = excluded.name, active = true, updated_at = now()`,
      [email, str(form, "name", 120), await hashPassword(password), role]);
  } else {
    await db.query(`update admin_users set role = $2, name = coalesce(nullif($3,''), name), active = $4, updated_at = now() where email = $1`, [email, role, str(form, "name", 120), !bool(form, "deactivate")]);
  }
  revalidatePath(`${A}/users`);
  redirect(`${A}/users?msg=Saved`);
}
