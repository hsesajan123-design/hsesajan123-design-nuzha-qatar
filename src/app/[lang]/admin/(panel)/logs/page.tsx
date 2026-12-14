import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { dt, H1, Pill, Table } from "@/components/admin";

export default async function AdminLogs({ searchParams }: PageProps<"/[lang]/admin/logs">) {
  await requireAdmin("viewer");
  const sp = await searchParams;
  const level = ["info", "warn", "error"].includes(String(sp.level)) ? String(sp.level) : null;
  const db = await getDb();
  const rows = await db.query<{ id: string; job: string; level: string; message: string; context: unknown; created_at: string }>(
    `select id, job, level, message, context, created_at from scheduled_job_logs where ($1::text is null or level = $1) order by created_at desc limit 300`, [level]);
  return (
    <div className="space-y-6">
      <H1 sub="Scheduled job logs, API errors and admin actions.">Errors &amp; logs</H1>
      <nav className="flex gap-2">{[null, "error", "warn", "info"].map((l) => <a key={String(l)} href={l ? `?level=${l}` : "?"} className={`chip px-4 py-1.5 ${l === level ? "bg-date-700 text-cream" : ""}`}>{l ?? "all"}</a>)}</nav>
      <Table head={["Time", "Job", "Level", "Message"]}>
        {rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap px-3 py-2 text-xs">{dt(r.created_at)}</td><td className="px-3 py-2">{r.job}</td><td className="px-3 py-2"><Pill v={r.level} /></td><td className="px-3 py-2 text-xs">{r.message}</td></tr>)}
      </Table>
    </div>
  );
}
