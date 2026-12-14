import Link from "next/link";
import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { areaName } from "@/lib/content/areas";
import { dt, Flash, H1, Pill, Table } from "@/components/admin";
import { saveHotel, runHotelSyncNow } from "../../actions";

const CATS = ["budget", "luxury", "family", "beachfront", "romantic", "business"];

export default async function AdminHotels({ searchParams }: PageProps<"/[lang]/admin/hotels">) {
  const u = await requireAdmin("viewer");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const edit = typeof sp.edit === "string" && /^[0-9a-f-]{36}$/.test(sp.edit) ? sp.edit : null;
  const db = await getDb();
  const rows = await db.query<{ id: string; slug: string; name_en: string; area: string; star_rating: number | null; status: string; is_demo: boolean; is_sponsored: boolean; info_updated_at: string | null; refs: string | null; offers: number }>(
    `select h.id, h.slug, h.name_en, h.area, h.star_rating, h.status, h.is_demo, h.is_sponsored, h.info_updated_at,
       (select string_agg(provider_id || ':' || external_id, ', ') from hotel_provider_refs r where r.hotel_id = h.id) refs,
       (select count(*)::int from hotel_offers o where o.hotel_id = h.id and o.verify_status = 'verified') offers
     from hotels h where ($1 = '' or h.name_en ilike '%' || $1 || '%') order by h.name_en limit 300`, [q]);
  const h = edit ? (await db.query<Record<string, unknown>>(`select * from hotels where id = $1`, [edit]))[0] : null;
  const editor = can(u, "editor");
  return (
    <div className="space-y-6">
      <H1 sub="Provider data (names, ratings, prices) is refreshed automatically; NUZHA editorial fields below are kept across syncs.">Hotels</H1>
      <Flash msg={sp.msg} />
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search hotel name" className="field max-w-xs" /><button className="btn-ghost">Search</button></form>
      {h && editor && (
        <form action={saveHotel} className="card grid gap-4 p-5 md:grid-cols-2">
          <input type="hidden" name="id" value={String(h.id)} />
          <h2 className="text-2xl text-date-700 md:col-span-2">Edit: {String(h.name_en)}</h2>
          <label><span className="label">Arabic name</span><input name="name_ar" defaultValue={String(h.name_ar ?? "")} dir="rtl" className="field" /></label>
          <label><span className="label">Arabic address</span><input name="address_ar" defaultValue={String(h.address_ar ?? "")} dir="rtl" className="field" /></label>
          <label><span className="label">Description (EN)</span><textarea name="description_en" rows={4} defaultValue={String(h.description_en ?? "")} className="field" /></label>
          <label><span className="label">Description (AR)</span><textarea name="description_ar" rows={4} defaultValue={String(h.description_ar ?? "")} dir="rtl" className="field" /></label>
          <label><span className="label">Child policy (AR)</span><input name="child_policy_ar" defaultValue={String(h.child_policy_ar ?? "")} dir="rtl" className="field" /></label>
          <label><span className="label">Extra-bed policy (AR)</span><input name="extra_bed_policy_ar" defaultValue={String(h.extra_bed_policy_ar ?? "")} dir="rtl" className="field" /></label>
          <fieldset className="md:col-span-2"><legend className="label">Categories</legend><div className="flex flex-wrap gap-4">{CATS.map((c) => <label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" name="categories" value={c} defaultChecked={(h.categories as string[]).includes(c)} />{c}</label>)}</div></fieldset>
          <label className="md:col-span-2"><span className="label">Authorised images – one per line: https://url | credit (leave empty to keep provider images)</span><textarea name="images" rows={3} className="field num" placeholder="https://example.com/photo.jpg | © Photographer, licensed" /></label>
          <label><span className="label">Status</span><select name="status" defaultValue={String(h.status)} className="field"><option value="active">active</option><option value="hidden">hidden</option></select></label>
          <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" name="is_sponsored" defaultChecked={Boolean(h.is_sponsored)} /> Sponsored placement (shown with a “Sponsored” label, never in Best Value)</label>
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary">Save</button><Link href="/en/admin/hotels" className="btn-ghost">Cancel</Link></div>
        </form>
      )}
      <Table head={["Hotel", "Area", "Stars", "Provider IDs", "Verified offers", "Info updated", "Flags", ""]}>
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="px-3 py-2"><Link href={`/en/hotels/${r.slug}`} className="font-medium text-terracotta-600" target="_blank">{r.name_en}</Link></td>
            <td className="px-3 py-2">{areaName(r.area, "en")}</td><td className="px-3 py-2">{r.star_rating ?? "—"}</td>
            <td className="max-w-[180px] truncate px-3 py-2 text-xs" title={r.refs ?? ""}>{r.refs}</td><td className="px-3 py-2">{r.offers}</td><td className="px-3 py-2 text-xs">{dt(r.info_updated_at)}</td>
            <td className="space-x-1 px-3 py-2">{r.is_demo && <Pill v="demo" />}{r.is_sponsored && <Pill v="sponsored" />}{r.status === "hidden" && <Pill v="hidden" />}</td>
            <td className="px-3 py-2">{editor && <Link href={`/en/admin/hotels?edit=${r.id}`} className="text-xs font-semibold text-terracotta-600">Edit</Link>}</td>
          </tr>
        ))}
      </Table>
      {editor && <form action={runHotelSyncNow}><button className="btn-ghost">Run hotel sync now</button></form>}
    </div>
  );
}
