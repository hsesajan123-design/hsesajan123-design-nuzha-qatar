import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { dt, H1, Pill, Table } from "@/components/admin";

export default async function AdminSync() {
  await requireAdmin("viewer");
  const db = await getDb();
  const runs = await db.query<{ id: string; trigger: string; slot: string | null; status: string; started_at: string; finished_at: string | null; hotels_total: number; hotels_updated: number; hotels_created: number; offers_refreshed: number; offers_expired: number; failures: number; initiated_by: string }>(`select * from hotel_sync_runs order by started_at desc limit 40`);
  const results = await db.query<{ run_id: string; provider_id: string; status: string; attempts: number; hotels_seen: number; offers_refreshed: number; error: string | null }>(`select run_id, provider_id, status, attempts, hotels_seen, offers_refreshed, error from hotel_sync_provider_results where run_id = any($1)`, [runs.map((r) => r.id)]);
  const eruns = await db.query<{ id: string; trigger: string; status: string; started_at: string; events_seen: number; events_created: number; events_updated: number; events_cancelled: number; events_postponed: number; events_completed: number; flagged_for_review: number; failures: number }>(`select * from event_sync_runs order by started_at desc limit 30`);
  return (
    <div className="space-y-8">
      <H1 sub="Every scheduled (cron), manual and retry run with per-provider results.">Synchronisation history</H1>
      <section>
        <h2 className="mb-3 text-2xl text-date-700">Hotel sync runs</h2>
        <Table head={["Started", "Trigger", "Slot", "Status", "Hotels", "Updated/new", "Offers refreshed", "Expired", "Failures", "Providers"]}>
          {runs.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="px-3 py-2 text-xs">{dt(r.started_at)}</td><td className="px-3 py-2">{r.trigger}<p className="text-[11px] text-muted">{r.initiated_by}</p></td><td className="num px-3 py-2 text-xs">{r.slot ?? "—"}</td>
              <td className="px-3 py-2"><Pill v={r.status} /></td><td className="px-3 py-2">{r.hotels_total}</td><td className="px-3 py-2">{r.hotels_updated}/{r.hotels_created}</td><td className="px-3 py-2">{r.offers_refreshed}</td><td className="px-3 py-2">{r.offers_expired}</td><td className="px-3 py-2">{r.failures}</td>
              <td className="px-3 py-2 text-xs">{results.filter((x) => x.run_id === r.id).map((x) => <div key={x.provider_id} title={x.error ?? ""}>{x.provider_id}: <Pill v={x.status} /> {x.attempts > 1 ? `(${x.attempts} tries)` : ""} {x.error && <span className="text-red-700">{x.error.slice(0, 60)}</span>}</div>)}</td>
            </tr>
          ))}
        </Table>
      </section>
      <section>
        <h2 className="mb-3 text-2xl text-date-700">Event sync runs</h2>
        <Table head={["Started", "Trigger", "Status", "Seen", "New", "Updated", "Cancelled", "Postponed", "Completed", "Flagged", "Failures"]}>
          {eruns.map((r) => <tr key={r.id}><td className="px-3 py-2 text-xs">{dt(r.started_at)}</td><td className="px-3 py-2">{r.trigger}</td><td className="px-3 py-2"><Pill v={r.status} /></td><td className="px-3 py-2">{r.events_seen}</td><td className="px-3 py-2">{r.events_created}</td><td className="px-3 py-2">{r.events_updated}</td><td className="px-3 py-2">{r.events_cancelled}</td><td className="px-3 py-2">{r.events_postponed}</td><td className="px-3 py-2">{r.events_completed}</td><td className="px-3 py-2">{r.flagged_for_review}</td><td className="px-3 py-2">{r.failures}</td></tr>)}
        </Table>
      </section>
    </div>
  );
}
