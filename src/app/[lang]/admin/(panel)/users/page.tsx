import { getDb } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/session";
import { dt, Flash, H1, Pill, Table } from "@/components/admin";
import { saveUser } from "../../actions";

export default async function AdminUsers({ searchParams }: PageProps<"/[lang]/admin/users">) {
  const u = await requireAdmin("viewer");
  const sp = await searchParams;
  const db = await getDb();
  const rows = await db.query<{ id: string; email: string; name: string; role: string; active: boolean; last_login_at: string | null }>(`select id, email, name, role, active, last_login_at from admin_users order by email`);
  return (
    <div className="space-y-6">
      <H1 sub="Roles: owner (everything incl. users & providers), editor (content and manual syncs), viewer (read-only).">Admin users</H1>
      <Flash msg={sp.msg} />
      <Table head={["Email", "Name", "Role", "Active", "Last login"]}>
        {rows.map((r) => <tr key={r.id}><td className="px-3 py-2">{r.email}</td><td className="px-3 py-2">{r.name}</td><td className="px-3 py-2"><Pill v={r.role} /></td><td className="px-3 py-2">{r.active ? "yes" : "no"}</td><td className="px-3 py-2 text-xs">{dt(r.last_login_at)}</td></tr>)}
      </Table>
      {can(u, "owner") && (
        <form action={saveUser} className="card grid max-w-xl gap-3 p-5">
          <h2 className="text-2xl text-date-700">Add or update user</h2>
          <label><span className="label">Email</span><input name="email" type="email" required className="field" /></label>
          <label><span className="label">Name</span><input name="name" className="field" /></label>
          <label><span className="label">Role</span><select name="role" className="field"><option>editor</option><option>viewer</option><option>owner</option></select></label>
          <label><span className="label">New password (12+ characters; leave empty to only change role/status)</span><input name="password" type="password" minLength={12} autoComplete="new-password" className="field" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="deactivate" /> Deactivate this user</label>
          <button className="btn-primary">Save user</button>
        </form>
      )}
    </div>
  );
}
