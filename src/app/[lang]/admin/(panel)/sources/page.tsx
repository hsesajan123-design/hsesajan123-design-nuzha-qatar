import Link from "next/link";
import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { dt, Flash, H1, Pill, Table } from "@/components/admin";
import { runEventSyncNow, saveSource } from "../../actions";

export default async function AdminSources({ searchParams }: PageProps<"/[lang]/admin/sources">) {
  const u = await requireAdmin("viewer");
  const sp = await searchParams;
  const db = await getDb();
  const rows = await db.query<{ id: string; slug: string; name: string; kind: string; url: string | null; website: string | null; trusted: boolean; auto_approve: boolean; enabled: boolean; refresh_hours: number; last_checked_at: string | null; last_success_at: string | null; last_error: string | null; notes: string | null; events: number }>(
    `select s.*, (select count(*)::int from events e where e.source_id = s.id) events from event_sources s order by s.priority, s.name`);
  const edit = typeof sp.edit === "string" ? (sp.edit === "new" ? {} as Record<string, unknown> : rows.find((r) => r.id === sp.edit) as Record<string, unknown> | undefined) : undefined;
  const editor = can(u, "editor");
  return (
    <div className="space-y-6">
      <H1 sub="Add a feed only when the source permits automated use (official API, ICS calendar, RSS or JSON feed, or written permission). Sources are checked at least every 24 hours.">Event sources</H1>
      <Flash msg={sp.msg} />
      {editor && <Link href="?edit=new" className="btn-primary">Add source</Link>}
      {edit && editor && (
        <form action={saveSource} className="card grid gap-4 p-5 md:grid-cols-2">
          {edit.id ? <input type="hidden" name="id" value={String(edit.id)} /> : null}
          <label><span className="label">Name</span><input name="name" required defaultValue={String(edit.name ?? "")} className="field" /></label>
          <label><span className="label">Type</span><select name="kind" defaultValue={String(edit.kind ?? "manual")} className="field"><option value="manual">Manual (no feed)</option><option value="ics">iCalendar (ICS)</option><option value="rss">RSS (with ev: event module)</option><option value="json">JSON feed</option></select></label>
          <label><span className="label">Feed URL</span><input name="url" type="url" defaultValue={String(edit.url ?? "")} className="field" /></label>
          <label><span className="label">Website</span><input name="website" type="url" defaultValue={String(edit.website ?? "")} className="field" /></label>
          <label><span className="label">Check every (hours, max 24 recommended)</span><input name="refresh_hours" type="number" min={1} max={168} defaultValue={String(edit.refresh_hours ?? 24)} className="field num" /></label>
          <label><span className="label">Notes (permission / licence reference)</span><input name="notes" defaultValue={String(edit.notes ?? "")} className="field" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={edit.enabled !== false} /> Enabled</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="trusted" defaultChecked={Boolean(edit.trusted)} /> Official / trusted source (imports marked verified)</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="auto_approve" defaultChecked={Boolean(edit.auto_approve)} /> Auto-approve new events (trusted sources only)</label>
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary">Save</button><Link href="?" className="btn-ghost">Cancel</Link></div>
        </form>
      )}
      <Table head={["Source", "Type", "Enabled", "Trusted", "Every", "Events", "Last checked", "Last success", "Last error", ""]}>
        {rows.map((s) => (
          <tr key={s.id} className="align-top">
            <td className="px-3 py-2"><p className="font-medium">{s.name}</p>{s.website && <a href={s.website} target="_blank" rel="noopener" className="text-xs text-terracotta-600">{s.website}</a>}{s.url && <p className="max-w-[240px] truncate text-xs text-muted">{s.url}</p>}</td>
            <td className="px-3 py-2">{s.kind}</td><td className="px-3 py-2">{s.enabled ? "yes" : "no"}</td><td className="px-3 py-2">{s.trusted ? "yes" : "no"}{s.auto_approve ? " · auto" : ""}</td><td className="px-3 py-2">{s.refresh_hours}h</td><td className="px-3 py-2">{s.events}</td>
            <td className="px-3 py-2 text-xs">{dt(s.last_checked_at)}</td><td className="px-3 py-2 text-xs">{dt(s.last_success_at)}</td><td className="max-w-[200px] px-3 py-2 text-xs text-red-700">{s.last_error ?? (s.kind === "manual" ? <Pill v="manual" /> : "")}</td>
            <td className="space-y-1 px-3 py-2">{editor && <><Link href={`?edit=${s.id}`} className="block text-xs font-semibold text-terracotta-600">Edit</Link>{s.kind !== "manual" && <form action={runEventSyncNow}><input type="hidden" name="source" value={s.id} /><button className="text-xs font-semibold text-terracotta-600">Sync now</button></form>}</>}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
