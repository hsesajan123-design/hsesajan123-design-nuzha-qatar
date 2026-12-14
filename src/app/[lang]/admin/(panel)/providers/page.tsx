import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { PROVIDER_BY_ID } from "@/lib/providers";
import { dt, H1, Pill, Table } from "@/components/admin";
import { runHotelSyncNow, toggleProvider } from "../../actions";

export default async function AdminProviders() {
  const u = await requireAdmin("viewer");
  const db = await getDb();
  const rows = await db.query<{ id: string; name: string; kind: string; enabled: boolean; api_status: string; min_refresh_hours: number; website: string | null; notes: string | null; last_attempt_at: string | null; last_success_at: string | null; last_error: string | null; refs: number }>(
    `select p.*, (select count(*)::int from hotel_provider_refs r where r.provider_id = p.id) refs from hotel_providers p order by p.id`);
  return (
    <div className="space-y-6">
      <H1 sub="Credentials are read from server-side environment variables only – they are never stored in the database or sent to browsers.">Booking providers</H1>
      <Table head={["Provider", "Type", "Status", "Credentials", "Refresh limit", "Properties", "Last attempt", "Last success", "Last error", ""]}>
        {rows.map((p) => {
          const a = PROVIDER_BY_ID[p.id];
          const configured = a?.isConfigured(process.env);
          return (
            <tr key={p.id} className="align-top">
              <td className="px-3 py-2"><p className="font-medium">{p.name}</p><p className="max-w-[220px] text-xs text-muted">{p.notes}</p></td>
              <td className="px-3 py-2">{p.kind}</td>
              <td className="px-3 py-2"><Pill v={p.enabled ? p.api_status : "disabled"} /></td>
              <td className="px-3 py-2 text-xs">{a?.requiredEnv.length ? a.requiredEnv.map((e) => <div key={e}><code>{e}</code> {process.env[e] ? "✓" : "✗"}</div>) : "—"}{configured === false && a?.kind === "api" && <p className="text-amber-700">Awaiting partner approval</p>}</td>
              <td className="px-3 py-2">{p.min_refresh_hours}h</td>
              <td className="px-3 py-2">{p.refs}</td>
              <td className="px-3 py-2 text-xs">{dt(p.last_attempt_at)}</td>
              <td className="px-3 py-2 text-xs">{dt(p.last_success_at)}</td>
              <td className="max-w-[200px] px-3 py-2 text-xs text-red-700">{p.last_error}</td>
              <td className="space-y-1 px-3 py-2">
                {can(u, "owner") && <form action={toggleProvider}><input type="hidden" name="id" value={p.id} /><button className="text-xs font-semibold text-terracotta-600">{p.enabled ? "Disable" : "Enable"}</button></form>}
                {can(u, "editor") && p.enabled && <form action={runHotelSyncNow}><input type="hidden" name="provider" value={p.id} /><button className="text-xs font-semibold text-terracotta-600">Sync now</button></form>}
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}
