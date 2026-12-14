import Link from "next/link";
import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { AREAS } from "@/lib/content/areas";
import { dt, Flash, H1, Table } from "@/components/admin";
import { saveDestination } from "../../actions";

export default async function AdminDestinations({ searchParams }: PageProps<"/[lang]/admin/destinations">) {
  const u = await requireAdmin("viewer");
  const sp = await searchParams;
  const db = await getDb();
  const rows = await db.query<Record<string, unknown> & { id: string; slug: string; name_en: string; area: string; featured: boolean; updated_at: string; categories: string[] }>(
    `select d.*, coalesce((select array_agg(category_code) from destination_categories c where c.destination_id = d.id), '{}') categories from destinations d order by d.sort, d.name_en`);
  const cats = await db.query<{ code: string; name_en: string }>(`select code, name_en from tourism_categories`);
  const x = typeof sp.edit === "string" ? (sp.edit === "new" ? { categories: [] } as Record<string, unknown> : rows.find((r) => r.id === sp.edit)) : undefined;
  const editor = can(u, "editor");
  const lines = (v: unknown) => (Array.isArray(v) ? v.join("\n") : "");
  const tri = (v: unknown) => (v === true ? "yes" : v === false ? "no" : "");
  return (
    <div className="space-y-6">
      <H1 sub="Upload only photographs you are licensed or authorised to use, and add the credit. Leave the image as art:desert etc. to use NUZHA's built-in illustrations.">Destinations</H1>
      <Flash msg={sp.msg} />
      {editor && <Link href="?edit=new" className="btn-primary">Add destination</Link>}
      {x && editor && (
        <form action={saveDestination} className="card grid gap-4 p-5 md:grid-cols-2">
          {x.id ? <input type="hidden" name="id" value={String(x.id)} /> : null}
          <label><span className="label">Name (EN)</span><input name="name_en" required defaultValue={String(x.name_en ?? "")} className="field" /></label>
          <label><span className="label">Name (AR)</span><input name="name_ar" dir="rtl" defaultValue={String(x.name_ar ?? "")} className="field" /></label>
          <label><span className="label">Summary (EN)</span><input name="summary_en" defaultValue={String(x.summary_en ?? "")} className="field" /></label>
          <label><span className="label">Summary (AR)</span><input name="summary_ar" dir="rtl" defaultValue={String(x.summary_ar ?? "")} className="field" /></label>
          <label><span className="label">Description (EN)</span><textarea name="description_en" rows={4} defaultValue={String(x.description_en ?? "")} className="field" /></label>
          <label><span className="label">Description (AR)</span><textarea name="description_ar" dir="rtl" rows={4} defaultValue={String(x.description_ar ?? "")} className="field" /></label>
          <label><span className="label">Attractions (EN, one per line)</span><textarea name="attractions_en" rows={3} defaultValue={lines(x.attractions_en)} className="field" /></label>
          <label><span className="label">Attractions (AR)</span><textarea name="attractions_ar" dir="rtl" rows={3} defaultValue={lines(x.attractions_ar)} className="field" /></label>
          <label><span className="label">Experiences (EN, one per line)</span><textarea name="experiences_en" rows={3} defaultValue={lines(x.experiences_en)} className="field" /></label>
          <label><span className="label">Experiences (AR)</span><textarea name="experiences_ar" dir="rtl" rows={3} defaultValue={lines(x.experiences_ar)} className="field" /></label>
          <label><span className="label">Area</span><select name="area" defaultValue={String(x.area ?? "doha")} className="field">{AREAS.map((a) => <option key={a.slug} value={a.slug}>{a.en}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-2"><label><span className="label">Latitude</span><input name="lat" defaultValue={x.lat != null ? String(x.lat) : ""} className="field num" /></label><label><span className="label">Longitude</span><input name="lng" defaultValue={x.lng != null ? String(x.lng) : ""} className="field num" /></label></div>
          <label><span className="label">Visit duration (EN)</span><input name="duration_en" defaultValue={String(x.duration_en ?? "")} className="field" /></label>
          <label><span className="label">Visit duration (AR)</span><input name="duration_ar" dir="rtl" defaultValue={String(x.duration_ar ?? "")} className="field" /></label>
          <label><span className="label">Official website</span><input name="official_url" type="url" defaultValue={String(x.official_url ?? "")} className="field" /></label>
          <label><span className="label">Free entry (only if verified)</span><select name="is_free" defaultValue={tri(x.is_free)} className="field"><option value="">Check official site</option><option value="yes">Free</option><option value="no">Paid</option></select></label>
          <label><span className="label">Image URL (https) or art:desert / art:souq …</span><input name="image_url" defaultValue={String(x.image_url ?? "")} className="field" /></label>
          <label><span className="label">Image credit / licence</span><input name="image_credit" defaultValue={String(x.image_credit ?? "")} className="field" /></label>
          <fieldset className="md:col-span-2"><legend className="label">Collections</legend><div className="flex flex-wrap gap-4">{cats.map((c) => <label key={c.code} className="flex items-center gap-2 text-sm"><input type="checkbox" name="categories" value={c.code} defaultChecked={(x.categories as string[]).includes(c.code)} />{c.name_en}</label>)}</div></fieldset>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={Boolean(x.featured)} /> Featured on homepage</label>
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary">Save</button><Link href="?" className="btn-ghost">Cancel</Link></div>
        </form>
      )}
      <Table head={["Destination", "Area", "Collections", "Featured", "Updated", ""]}>
        {rows.map((r) => <tr key={r.id}><td className="px-3 py-2"><Link href={`/en/explore/${r.slug}`} target="_blank" className="font-medium text-terracotta-600">{r.name_en}</Link></td><td className="px-3 py-2">{r.area}</td><td className="px-3 py-2 text-xs">{r.categories.join(", ")}</td><td className="px-3 py-2">{r.featured ? "★" : ""}</td><td className="px-3 py-2 text-xs">{dt(r.updated_at)}</td><td className="px-3 py-2">{editor && <Link href={`?edit=${r.id}`} className="text-xs font-semibold text-terracotta-600">Edit</Link>}</td></tr>)}
      </Table>
    </div>
  );
}
