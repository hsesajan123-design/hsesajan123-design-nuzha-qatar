import type { Db } from "./index";
import { hashPassword } from "@/lib/auth/password";
import { DESTINATIONS, TOURISM_CATEGORIES } from "@/lib/content/tourism";
import { DEMO_EVENTS, EVENT_CATEGORIES, EVENT_SOURCES, VENUES } from "@/lib/content/events";
import { PROVIDERS } from "@/lib/providers";
import { fromQatar, qatarParts, defaultStay, addDays } from "@/lib/util/time";

export const AMENITIES: { code: string; en: string; ar: string; filter: boolean }[] = [
  { code: "pool", en: "Swimming pool", ar: "مسبح", filter: true },
  { code: "wifi", en: "Free Wi-Fi", ar: "واي فاي مجاني", filter: true },
  { code: "breakfast", en: "Breakfast", ar: "إفطار", filter: true },
  { code: "parking", en: "Parking", ar: "موقف سيارات", filter: true },
  { code: "gym", en: "Gym", ar: "صالة رياضية", filter: true },
  { code: "spa", en: "Spa", ar: "سبا", filter: true },
  { code: "beach", en: "Beach access", ar: "وصول إلى الشاطئ", filter: false },
  { code: "kids_club", en: "Kids' club", ar: "نادي الأطفال", filter: false },
  { code: "restaurant", en: "Restaurant", ar: "مطعم", filter: false },
  { code: "kitchen", en: "Kitchenette", ar: "مطبخ صغير", filter: false },
];

const PROVIDER_META: Record<string, { website: string; notes: string }> = {
  booking: { website: "https://www.booking.com/affiliate-program/", notes: "Demand API – needs Booking.com Affiliate Partner approval and API token." },
  expedia: { website: "https://partner.expediagroup.com/", notes: "Rapid API – covers Expedia and Hotels.com inventory. Needs Expedia Group partner approval." },
  agoda: { website: "https://partners.agoda.com/", notes: "Affiliate API (prices) + content feed. Needs Agoda affiliate approval." },
  hotelscom: { website: "https://www.hotels.com/", notes: "Prices via Expedia Group Rapid. Deep links with dates and guests always available." },
  tripcom: { website: "https://www.trip.com/partner/", notes: "Trip.com Affiliate – deep links with dates and guests. Price API access is by partnership only." },
  demo: { website: "", notes: "Generates clearly-labelled demonstration offers for the sample hotels. Disable with DEMO_MODE=false." },
};

/** Seed reference data (and demo content when demo = true). Idempotent. */
export async function seedDatabase(db: Db, opts: { demo: boolean }) {
  const q = db.query;
  for (const p of PROVIDERS) {
    const meta = PROVIDER_META[p.id];
    await q(
      `insert into hotel_providers (id, name, kind, min_refresh_hours, website, notes, api_status)
       values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do update set name = excluded.name, kind = excluded.kind, notes = excluded.notes`,
      [p.id, p.name, p.kind, p.minRefreshHours, meta?.website || null, meta?.notes ?? null, p.kind === "affiliate_link" ? "link_only" : "not_configured"],
    );
  }
  for (const a of AMENITIES) {
    await q(`insert into amenities (code, name_en, name_ar, is_filter) values ($1,$2,$3,$4) on conflict (code) do nothing`, [a.code, a.en, a.ar, a.filter]);
  }
  for (const c of EVENT_CATEGORIES) {
    await q(`insert into event_categories (code, group_code, name_en, name_ar) values ($1,$2,$3,$4) on conflict (code) do nothing`, [c.code, c.group, c.en, c.ar]);
  }
  for (const v of VENUES) {
    await q(
      `insert into event_venues (slug, name_en, name_ar, area, lat, lng, website, indoor) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (slug) do nothing`,
      [v.slug, v.en, v.ar, v.area, v.lat, v.lng, v.website, v.indoor],
    );
  }
  for (const s of EVENT_SOURCES) {
    if (s.slug === "nuzha-demo" && !opts.demo) continue;
    await q(
      `insert into event_sources (slug, name, kind, website, trusted, auto_approve, priority, notes)
       values ($1,$2,'manual',$3,$4,false,$5,$6) on conflict (slug) do nothing`,
      [s.slug, s.name, s.website, s.trusted, s.priority, s.website ? "No licensed machine-readable feed configured yet – events are entered and verified by the admin." : null],
    );
  }
  for (const c of TOURISM_CATEGORIES) {
    await q(`insert into tourism_categories (code, name_en, name_ar, description_en, description_ar) values ($1,$2,$3,$4,$5) on conflict (code) do nothing`, [c.code, c.en, c.ar, c.descEn, c.descAr]);
  }
  let sort = 0;
  for (const d of DESTINATIONS) {
    const rows = await q<{ id: string }>(
      `insert into destinations (slug, name_en, name_ar, summary_en, summary_ar, description_en, description_ar, area, lat, lng,
        attractions_en, attractions_ar, experiences_en, experiences_ar, visitor_types, duration_en, duration_ar, official_url, image_url, is_free, featured, sort)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       on conflict (slug) do nothing returning id`,
      [d.slug, d.en, d.ar, d.summaryEn, d.summaryAr, d.descEn, d.descAr, d.area, d.lat, d.lng, d.attractionsEn, d.attractionsAr, d.experiencesEn, d.experiencesAr,
        d.visitorTypes, d.durationEn, d.durationAr, d.officialUrl, `art:${d.art}`, d.isFree, d.featured, sort++],
    );
    if (rows[0]) for (const c of d.categories) await q(`insert into destination_categories values ($1,$2) on conflict do nothing`, [rows[0].id, c]);
  }

  // Qatar National Day is fixed on 18 December every year (official public holiday).
  const now = new Date();
  const p = qatarParts(now);
  const ndYear = p.m === 11 && p.d > 18 ? p.y + 1 : p.y;
  const editorial = await q<{ id: string }>(`select id from event_sources where slug = 'nuzha-editorial'`);
  const national = await q<{ id: string }>(`select id from event_venues where slug = 'doha-corniche'`);
  await q(
    `insert into events (slug, source_id, source_external_id, title_en, title_ar, description_en, description_ar, category_code, venue_id, area,
       start_at, end_at, all_day, family_friendly, indoor, status, review_status, verification, official_url, last_checked_at, last_verified_at)
     values ($1,$2,$3,$4,$5,$6,$7,'national-day',$8,'corniche',$9,$10,true,true,false,'scheduled','approved','verified','https://visitqatar.com/',now(),now())
     on conflict (slug) do nothing`,
    [`qatar-national-day-${ndYear}`, editorial[0]?.id, `national-day-${ndYear}`, `Qatar National Day ${ndYear}`, `اليوم الوطني لقطر ${ndYear}`,
      "Qatar celebrates its National Day every year on 18 December. Celebrations take place across the country; check Visit Qatar for the official programme, parade details and locations.",
      "تحتفل قطر بيومها الوطني في 18 ديسمبر من كل عام، وتقام الاحتفالات في أنحاء البلاد. راجع موقع Visit Qatar للاطلاع على البرنامج الرسمي وتفاصيل المسيرة والمواقع.",
      national[0]?.id, fromQatar(ndYear, 11, 18, 0).toISOString(), fromQatar(ndYear, 11, 18, 23, 59).toISOString()],
  );

  if (opts.demo) {
    const demoSrc = await q<{ id: string }>(`select id from event_sources where slug = 'nuzha-demo'`);
    for (const e of DEMO_EVENTS) {
      const v = VENUES.find((x) => x.slug === e.venue)!;
      const venue = await q<{ id: string }>(`select id from event_venues where slug = $1`, [e.venue]);
      const start = fromQatar(p.y, p.m, p.d + e.dayOffset, e.startHour);
      const endDay = p.d + e.dayOffset + e.days - 1 + (e.endHour < e.startHour ? 1 : 0);
      const end = fromQatar(p.y, p.m, endDay, e.endHour);
      const completed = end.getTime() < now.getTime();
      await q(
        `insert into events (slug, source_id, source_external_id, title_en, title_ar, description_en, description_ar, category_code, venue_id, area,
           start_at, end_at, timing_text, price_min, price_max, is_free, family_friendly, indoor, status, review_status, verification, is_demo,
           ticket_url, last_checked_at, last_verified_at)
         values ($1,$2,$1,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'approved','unverified',true,null,now(),null)
         on conflict (slug) do nothing`,
        [e.slug, demoSrc[0]?.id, e.en, e.ar, e.descEn, e.descAr, e.category, venue[0]?.id, v.area, start.toISOString(), end.toISOString(),
          `${String(e.startHour).padStart(2, "0")}:00 – ${String(e.endHour).padStart(2, "0")}:00`, e.priceMin, e.priceMax, e.isFree, e.family, e.indoor,
          completed ? "completed" : "scheduled"],
      );
    }
    // Keep upcoming weekends fresh in the scheduled sync.
    const stay = defaultStay(now);
    for (let w = 0; w < 4; w++) {
      const ci = addDays(stay.checkIn, w * 7);
      await q(
        `insert into tracked_searches (check_in, check_out, adults, children, rooms, reason) values ($1,$2,2,0,1,'weekend') on conflict do nothing`,
        [ci, addDays(ci, 2)],
      );
    }
  }

  await ensureAdminFromEnv(db, opts.demo);
}

/** Creates/updates the owner account from ADMIN_EMAIL / ADMIN_PASSWORD. */
export async function ensureAdminFromEnv(db: Db, demo: boolean) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const hash = await hashPassword(password);
    await db.query(
      `insert into admin_users (email, name, password_hash, role) values ($1,'Owner',$2,'owner')
       on conflict (email) do update set password_hash = excluded.password_hash, role = 'owner', active = true, updated_at = now()`,
      [email, hash],
    );
  } else if (demo && process.env.NODE_ENV !== "production") {
    // Local development only – never created in production builds.
    const hash = await hashPassword("nuzha-demo-admin");
    await db.query(`insert into admin_users (email, name, password_hash, role) values ('admin@nuzha.local','Demo admin',$1,'owner') on conflict (email) do nothing`, [hash]);
  }
}

/** Creates the sample hotels by running a real sync with the demo provider, then adds NUZHA editorial fields. */
export async function seedDemoHotels(db: Db) {
  const { runHotelSync } = await import("@/lib/sync/hotels");
  const { DEMO_HOTELS } = await import("@/lib/content/demo-hotels");
  const { AREA_BY_SLUG } = await import("@/lib/content/areas");
  await runHotelSync(db, { trigger: "manual", initiatedBy: "initial demo seed", providerIds: ["demo"], retry: { attempts: 1, baseDelayMs: 0 } });
  for (const h of DEMO_HOTELS) {
    await db.query(
      `update hotels set categories = $2, popularity = $3, description_ar = $4, address_ar = $5, child_policy_ar = $6, extra_bed_policy_ar = $7 where slug = $1`,
      [h.slug, h.categories, h.popularity, h.descAr, `${AREA_BY_SLUG[h.area]?.ar ?? ""}، قطر (عنوان نموذجي)`, "يرحب بالأطفال من جميع الأعمار (سياسة نموذجية).", "أسرّة إضافية عند الطلب حسب التوفر (سياسة نموذجية)."],
    );
  }
}
