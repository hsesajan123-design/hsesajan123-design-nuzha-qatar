import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import { GETAWAYS } from "@/lib/content/getaways";
import { NEAR_VENUE_PAGES } from "@/lib/content/events";
import { LEGAL } from "@/lib/content/legal";
import { TOURISM_CATEGORIES } from "@/lib/content/tourism";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

function entry(path: string, lastModified?: Date | string, priority = 0.6): MetadataRoute.Sitemap[number] {
  return {
    url: `${SITE_URL}/en${path}`,
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
    alternates: { languages: { en: `${SITE_URL}/en${path}`, ar: `${SITE_URL}/ar${path}` } },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await getDb();
  // Demo hotels/events are excluded from search engines.
  const hotels = await db.query<{ slug: string; updated_at: string }>(`select slug, updated_at from hotels where status = 'active' and not is_demo`);
  const events = await db.query<{ slug: string; updated_at: string }>(`select slug, updated_at from events where review_status = 'approved' and not is_demo and status <> 'completed'`);
  const dests = await db.query<{ slug: string; updated_at: string }>(`select slug, updated_at from destinations`);
  return [
    entry("", undefined, 1),
    ...["/hotels", "/events", "/explore", "/getaways", "/map", "/about"].map((p) => entry(p, undefined, 0.9)),
    ...NEAR_VENUE_PAGES.map((p) => entry(`/hotels/near/${p.slug}`, undefined, 0.8)),
    ...TOURISM_CATEGORIES.map((c) => entry(`/explore/collections/${c.code}`, undefined, 0.7)),
    ...GETAWAYS.map((g) => entry(`/getaways/${g.slug}`, undefined, 0.7)),
    ...Object.keys(LEGAL).map((k) => entry(`/legal/${k}`, undefined, 0.3)),
    ...dests.map((d) => entry(`/explore/${d.slug}`, d.updated_at, 0.8)),
    ...hotels.map((h) => entry(`/hotels/${h.slug}`, h.updated_at, 0.7)),
    ...events.map((e) => entry(`/events/${e.slug}`, e.updated_at, 0.7)),
  ];
}
