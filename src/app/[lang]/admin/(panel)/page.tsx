import Link from "next/link";
import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { PROVIDERS, isDemoMode } from "@/lib/providers";
import { nextHotelSyncTimes } from "@/lib/util/time";
import { dt, Flash, H1, Pill, Stat, Table } from "@/components/admin";
import { markNotificationsRead, retryFailedHotelProviders, runEventSyncNow, runHotelSyncNow } from "../actions";

export default async function AdminHome({ searchParams }: PageProps<"/[lang]/admin">) {
  const u = await requireAdmin("viewer");
  const sp = await searchParams;
  const db = await getDb();
  const one = async <T,>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p))[0];
  const [counts, lastHotel, lastHotelOk, lastEvent, lastEventOk, failedJobs, notes, providers, eventCounts] = await Promise.all([
    one<{ hotels: number; offers: number; failed: number; expired: number; pending: number }>(`select (select count(*)::int from hotels where status='active') hotels,
      (select count(*)::int from hotel_offers where verify_status='verified') offers, (select count(*)::int from hotel_offers where verify_status='failed') failed,
      (select count(*)::int from hotel_offers where verify_status='expired') expired, (select count(*)::int from hotel_offers where verify_status='pending') pending`),
    one<{ id: string; status: string; started_at: string; finished_at: string | null; hotels_updated: number; hotels_created: number; offers_refreshed: number; failures: number; offers_expired: number; trigger: string }>(`select * from hotel_sync_runs order by started_at desc limit 1`),
    one<{ finished_at: string }>(`select finished_at from hotel_sync_runs where status in ('success','partial') order by started_at desc limit 1`),
    one<{ status: string; started_at: string }>(`select status, started_at from event_sync_runs order by started_at desc limit 1`),
    one<{ finished_at: string }>(`select finished_at from event_sync_runs where status in ('success','partial') order by started_at desc limit 1`),
    db.query<{ job: string; message: string; created_at: string }>(`select job, message, created_at from scheduled_job_logs where level = 'error' order by created_at desc limit 8`),
    db.query<{ id: string; severity: string; title: string; body: string; created_at: string }>(`select * from admin_notifications where read_at is null order by created_at desc limit 10`),
    db.query<{ id: string; name: string; enabled: boolean; api_status: string; last_success_at: string | null; last_error: string | null; kind: string }>(`select id, name, enabled, api_status, last_success_at, last_error, kind from hotel_providers order by id`),
    one<{ pending: number; review: number; upcoming: number; cancelled: number }>(`select (select count(*)::int from events where review_status='pending') pending,
      (select count(*)::int from events where needs_review_reason is not null and review_status <> 'rejected' and status not in ('completed')) review,
      (select count(*)::int from events where review_status='approved' and status in ('scheduled','postponed') and coalesce(end_at,start_at) > now()) upcoming,
      (select count(*)::int from events where status='cancelled') cancelled`),
  ]);
  const next = nextHotelSyncTimes(new Date(), 1)[0];
  const editor = can(u, "editor");
  const live = PROVIDERS.filter((p) => p.kind === "api" && p.isConfigured(process.env)).length;
  return (
    <div className="space-y-8">
      <H1 sub="Monitor automated updates, providers and content without touching the database.">NUZHA control room</H1>
      <Flash msg={sp.msg} />
      {isDemoMode() && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Demo mode is ON: sample hotels/events and demo prices are generated and labelled on the site. Set <code>DEMO_MODE=false</code> once real provider credentials are configured. Live API providers configured: <b>{live}</b>.</p>}

      <section>
        <h2 className="mb-3 text-2xl text-date-700">Hotel synchronisation (00:00 &amp; 12:00 Qatar time)</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Total hotels" value={counts.hotels} />
          <Stat label="Active booking providers" value={providers.filter((p) => p.enabled && p.api_status === "active").length} />
          <Stat label="Hotels updated (last run)" value={(lastHotel?.hotels_updated ?? 0) + (lastHotel?.hotels_created ?? 0)} />
          <Stat label="Offers refreshed (last run)" value={lastHotel?.offers_refreshed ?? 0} />
          <Stat label="Failed updates (last run)" value={lastHotel?.failures ?? 0} tone={lastHotel?.failures ? "bad" : "ok"} />
          <Stat label="Expired offers" value={counts.expired} />
          <Stat label="Last successful update" value={<span className="text-base">{dt(lastHotelOk?.finished_at)}</span>} />
          <Stat label="Next scheduled update" value={<span className="text-base">{dt(next)}</span>} />
        </div>
        {editor && (
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={runHotelSyncNow}><button className="btn-primary">Run hotel sync now</button></form>
            <form action={retryFailedHotelProviders}><button className="btn-ghost">Retry failed providers</button></form>
            <Link href="/en/admin/sync" className="btn-ghost">View sync history</Link>
          </div>
        )}
        <p className="mt-2 text-xs text-muted">Manual runs are recorded separately and never cancel or replace the automatic 00:00 / 12:00 runs.</p>
      </section>

      <section>
        <h2 className="mb-3 text-2xl text-date-700">Provider status</h2>
        <Table head={["Provider", "Type", "Status", "Last success", "Last error"]}>
          {providers.map((p) => (
            <tr key={p.id}><td className="px-3 py-2 font-medium">{p.name}</td><td className="px-3 py-2">{p.kind}</td><td className="px-3 py-2"><Pill v={p.enabled ? p.api_status : "disabled"} /></td><td className="px-3 py-2">{dt(p.last_success_at)}</td><td className="max-w-xs truncate px-3 py-2 text-xs text-red-700" title={p.last_error ?? ""}>{p.last_error ?? ""}</td></tr>
          ))}
        </Table>
      </section>

      <section>
        <h2 className="mb-3 text-2xl text-date-700">Events</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Upcoming public events" value={eventCounts.upcoming} />
          <Stat label="Awaiting approval" value={eventCounts.pending} tone={eventCounts.pending ? "warn" : "ok"} />
          <Stat label="Flagged for review" value={eventCounts.review} tone={eventCounts.review ? "warn" : "ok"} />
          <Stat label="Last successful event sync" value={<span className="text-base">{dt(lastEventOk?.finished_at)}</span>} />
        </div>
        {editor && <div className="mt-4 flex flex-wrap gap-2"><form action={runEventSyncNow}><button className="btn-primary">Run event sync now</button></form><Link href="/en/admin/events?filter=review" className="btn-ghost">Review queue</Link></div>}
        {lastEvent && <p className="mt-2 text-xs text-muted">Last event run: <Pill v={lastEvent.status} /> {dt(lastEvent.started_at)}</p>}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-2xl text-date-700">Notifications</h2>{notes.length > 0 && <form action={markNotificationsRead}><button className="text-xs font-semibold text-terracotta-600">Mark all read</button></form>}</div>
          {notes.length ? <ul className="space-y-2">{notes.map((n) => <li key={n.id} className="card p-3 text-sm"><Pill v={n.severity} /> <b>{n.title}</b><p className="whitespace-pre-line text-xs text-muted">{n.body}</p><p className="text-[11px] text-muted">{dt(n.created_at)}</p></li>)}</ul> : <p className="text-sm text-muted">No unread notifications.</p>}
        </div>
        <div>
          <h2 className="mb-3 text-2xl text-date-700">Recent failed jobs / API errors</h2>
          {failedJobs.length ? <ul className="space-y-2">{failedJobs.map((j, i) => <li key={i} className="card p-3 text-sm"><Pill v="error" /> <span className="text-xs text-muted">{j.job} · {dt(j.created_at)}</span><p>{j.message}</p></li>)}</ul> : <p className="text-sm text-muted">No errors recorded.</p>}
        </div>
      </section>
    </div>
  );
}
