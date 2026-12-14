import "server-only";
import { getDb } from "@/lib/db";

export interface DestinationRow {
  id: string; slug: string; name_en: string; name_ar: string; summary_en: string; summary_ar: string; description_en: string; description_ar: string; area: string;
  lat: number | null; lng: number | null; attractions_en: string[]; attractions_ar: string[]; experiences_en: string[]; experiences_ar: string[]; visitor_types: string[];
  duration_en: string | null; duration_ar: string | null; official_url: string | null; image_url: string | null; image_credit: string | null; is_free: boolean | null;
  featured: boolean; categories: string[];
}

const SELECT = `select d.*, coalesce((select array_agg(category_code) from destination_categories dc where dc.destination_id = d.id), '{}') as categories from destinations d`;

export async function listDestinations(category?: string): Promise<DestinationRow[]> {
  const db = await getDb();
  if (category) return db.query<DestinationRow>(`${SELECT} where exists (select 1 from destination_categories dc where dc.destination_id = d.id and dc.category_code = $1) order by d.sort`, [category]);
  return db.query<DestinationRow>(`${SELECT} order by d.sort`);
}

export async function getDestination(slug: string) {
  const db = await getDb();
  return (await db.query<DestinationRow>(`${SELECT} where d.slug = $1`, [slug]))[0] ?? null;
}

export async function tourismCategories() {
  const db = await getDb();
  return db.query<{ code: string; name_en: string; name_ar: string; description_en: string; description_ar: string }>(`select * from tourism_categories`);
}
