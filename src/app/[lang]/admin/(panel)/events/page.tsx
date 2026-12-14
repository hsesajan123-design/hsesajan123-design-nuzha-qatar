import Link from "next/link";
import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { dt, Flash, H1, Pill, Table } from "@/components/admin";
import { reviewEvent, runEventSyncNow, saveEvent } from "../../actions";

const FILTERS = { review: "Needs review", pending: "Awaiting approval", upcoming: "Upcoming approved", cancelled: "Cancelled / postponed", past: "Completed (history)", all: "All" } as const;
type F = keyof typeof FILTERS;

const local = (v: string | null) => (v ? new Date(new Date(v).getTime() + 3 * 3600000).toISOString().slice(0, 16) : "");

export default async function AdminEvents({ searchParams }: PageProps<"/[lang]/admin/events">) {
  const u = await requireAdmin("viewer");
  const sp = await searchParams;
  const filter: F = (Object.keys(FILTERS) as F[]).includes(sp.filter as F) ? (sp.filter as F) : "review";
  const editId = typeof sp.edit === "string" ? sp.edit : null;
  const db = await getDb();
  const where = {
    review: `e.needs_review_reason is not null and e.review_status <> 'rejected' and e.status <> 'completed'`,
    pending: `e.review_status = 'pending'`,
    upcoming: `e.review_status = 'approved' and e.status = 'scheduled' and coalesce(e.end_at, e.start_at) > now()`,
    cancelled: `e.status in ('cancelled','postponed')`,
    past: `e.status = 'completed'`,
    all: `true`,
  }[filter];
  const rows = await db.query<{ id: string; slug: string; title_en: string; start_at: string; status: string; review_status: string; verification: string; needs_review_reason: string | null; source: string | null; is_demo: boolean; last_checked_at: string | null; link_ok: boolean | null }>(
    `select e.id, e.slug, e.title_en, e.start_at, e.status, e.review_status, e.verification, e.needs_review_reason, s.name source, e.is_demo, e.last_checked_at, e.link_ok
     from events e left join event_sources s on s.id = e.source_id where ${where} order by e.start_at limit 300`);
  const cats = await db.query<{ code: string; name_en: string; group_code: string }>(`select code, name_en, group_code from event_categories order by group_code, name_en`);
  const venues = await db.query<{ id: string; name_en: string }>(`select id, name_en from event_venues order by name_en`);
  const e = editId === "new" ? {} as Record<string, unknown> : editId && /^[0-9a-f-]{36}$/.test(editId) ? (await db.query<Record<string, unknown>>(`select * from events where id = $1`, [editId]))[0] : null;
  const editor = can(u, "editor");
  const tri = (v: unknown) => (v === true ? "yes" : v === false ? "no" : "");
  const act = (id: string, action: string, label: string) => <form action={reviewEvent} className="inline"><input type="hidden" name="id" value={id} /><input type="hidden" name="action" value={action} /><button className="text-xs font-semibold text-terracotta-600 hover:underline">{label}</button></form>;
  return (
    <div className="space-y-6">
      <H1 sub="Only approved events appear publicly. Imported events from untrusted sources wait here for approval; uncertain changes are flagged, never auto-published.">Events</H1>
      <Flash msg={sp.msg} />
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(FILTERS) as F[]).map((k) => <Link key={k} href={`?filter=${k}`} className={`chip px-4 py-1.5 ${k === filter ? "bg-date-700 text-cream" : ""}`}>{FILTERS[k]}</Link>)}
        {editor && <Link href={`?filter=${filter}&edit=new`} className="btn-primary ms-auto">Add event</Link>}
        {editor && <form action={runEventSyncNow}><button className="btn-ghost">Run event sync</button></form>}
      </div>
      {e && editor && (
        <form action={saveEvent} className="card grid gap-4 p-5 md:grid-cols-2">
          {e.id ? <input type="hidden" name="id" value={String(e.id)} /> : null}
          <h2 className="text-2xl text-date-700 md:col-span-2">{e.id ? `Edit: ${e.title_en}` : "Add event"}</h2>
          <label><span className="label">Title (EN) *</span><input name="title_en" required defaultValue={String(e.title_en ?? "")} className="field" /></label>
          <label><span className="label">Title (AR)</span><input name="title_ar" dir="rtl" defaultValue={String(e.title_ar ?? "")} className="field" /></label>
          <label><span className="label">Description (EN)</span><textarea name="description_en" rows={3} defaultValue={String(e.description_en ?? "")} className="field" /></label>
          <label><span className="label">Description (AR)</span><textarea name="description_ar" dir="rtl" rows={3} defaultValue={String(e.description_ar ?? "")} className="field" /></label>
          <label><span className="label">Category *</span><select name="category_code" defaultValue={String(e.category_code ?? "festival")} className="field">{cats.map((c) => <option key={c.code} value={c.code}>{c.group_code} · {c.name_en}</option>)}</select></label>
          <label><span className="label">Venue</span><select name="venue_id" defaultValue={String(e.venue_id ?? "")} className="field"><option value="">Other (type below)</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name_en}</option>)}</select></label>
          <label><span className="label">Venue text (if not listed)</span><input name="venue_text" defaultValue={String(e.venue_text ?? "")} className="field" /></label>
          <label><span className="label">Timing text</span><input name="timing_text" defaultValue={String(e.timing_text ?? "")} placeholder="e.g. 19:00 – 22:00" className="field" /></label>
          <label><span className="label">Start (Qatar time) *</span><input type="datetime-local" name="start_at" required defaultValue={local(e.start_at ? String(e.start_at) : null)} className="field num" /></label>
          <label><span className="label">End (Qatar time)</span><input type="datetime-local" name="end_at" defaultValue={local(e.end_at ? String(e.end_at) : null)} className="field num" /></label>
          <label><span className="label">Price min (QAR)</span><input type="number" step="1" name="price_min" defaultValue={e.price_min != null ? String(e.price_min) : ""} className="field num" /></label>
          <label><span className="label">Price max (QAR)</span><input type="number" step="1" name="price_max" defaultValue={e.price_max != null ? String(e.price_max) : ""} className="field num" /></label>
          {(["is_free", "family_friendly", "indoor"] as const).map((k) => <label key={k}><span className="label">{k.replace("_", " ")} (verified only)</span><select name={k} defaultValue={tri(e[k])} className="field"><option value="">Not verified</option><option value="yes">Yes</option><option value="no">No</option></select></label>)}
          <label><span className="label">Official ticket link</span><input type="url" name="ticket_url" defaultValue={String(e.ticket_url ?? "")} className="field" /></label>
          <label><span className="label">Official event page</span><input type="url" name="official_url" defaultValue={String(e.official_url ?? "")} className="field" /></label>
          <label><span className="label">Authorised image / poster URL</span><input type="url" name="image_url" defaultValue={String(e.image_url ?? "")} className="field" /></label>
          <label><span className="label">Status</span><select name="status" defaultValue={String(e.status ?? "scheduled")} className="field"><option>scheduled</option><option>postponed</option><option>cancelled</option><option>completed</option></select></label>
          <label><span className="label">Verification</span><select name="verification" defaultValue={String(e.verification ?? "unverified")} className="field"><option value="verified">Verified with official source</option><option value="unverified">Unverified announcement</option></select></label>
          <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" name="all_day" defaultChecked={Boolean(e.all_day)} /> All-day</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_sponsored" defaultChecked={Boolean(e.is_sponsored)} /> Sponsored listing (labelled on site)</label>
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary">Save event</button><Link href={`?filter=${filter}`} className="btn-ghost">Cancel</Link></div>
        </form>
      )}
      <Table head={["Event", "Start", "Source", "Status", "Review", "Verified", "Flag", "Actions"]}>
        {rows.map((r) => (
          <tr key={r.id} className="align-top">
            <td className="px-3 py-2"><Link href={`/en/events/${r.slug}`} target="_blank" className="font-medium text-terracotta-600">{r.title_en}</Link>{r.is_demo && <> <Pill v="demo" /></>}</td>
            <td className="whitespace-nowrap px-3 py-2 text-xs">{dt(r.start_at)}</td><td className="px-3 py-2 text-xs">{r.source}</td>
            <td className="px-3 py-2"><Pill v={r.status} /></td><td className="px-3 py-2"><Pill v={r.review_status} /></td><td className="px-3 py-2"><Pill v={r.verification} /></td>
            <td className="max-w-[220px] px-3 py-2 text-xs text-amber-800">{r.needs_review_reason}{r.link_ok === false && <p className="text-red-700">Link not responding</p>}</td>
            <td className="space-x-2 whitespace-nowrap px-3 py-2">{editor && <>
              <Link href={`?filter=${filter}&edit=${r.id}`} className="text-xs font-semibold text-terracotta-600">Edit</Link>
              {r.review_status !== "approved" && act(r.id, "approve", "Approve")}
              {r.review_status !== "rejected" && act(r.id, "reject", "Remove")}
              {r.verification !== "verified" && act(r.id, "verify", "Mark verified")}
              {r.status !== "cancelled" && act(r.id, "cancel", "Cancel")}
              {r.status === "scheduled" && act(r.id, "postpone", "Postpone")}
              {r.status !== "scheduled" && r.status !== "completed" && act(r.id, "reinstate", "Reinstate")}
              {r.needs_review_reason && act(r.id, "clear", "Clear flag")}
            </>}</td>
          </tr>
        ))}
      </Table>
      {!rows.length && <p className="text-sm text-muted">Nothing here.</p>}
    </div>
  );
}
