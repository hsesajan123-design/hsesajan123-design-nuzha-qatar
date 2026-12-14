import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { dt, H1, Pill, Table } from "@/components/admin";

export default async function AdminOffers({ searchParams }: PageProps<"/[lang]/admin/offers">) {
  await requireAdmin("viewer");
  const sp = await searchParams;
  const status = ["failed", "expired", "pending", "verified"].includes(String(sp.status)) ? String(sp.status) : "failed";
  const db = await getDb();
  const rows = await db.query<{ id: string; name_en: string; provider_id: string; room_name: string; check_in: string; check_out: string; total_price: number; currency: string; data_status: string; verify_status: string; last_verified_at: string | null }>(
    `select o.id, h.name_en, o.provider_id, o.room_name, to_char(o.check_in,'YYYY-MM-DD') check_in, to_char(o.check_out,'YYYY-MM-DD') check_out, o.total_price, o.currency, o.data_status, o.verify_status, o.last_verified_at
     from hotel_offers o join hotels h on h.id = o.hotel_id where o.verify_status = $1 order by o.updated_at desc limit 300`, [status]);
  return (
    <div className="space-y-6">
      <H1 sub="Failed offers are kept but never shown as verified; expired offers are excluded from comparisons.">Offers</H1>
      <nav className="flex gap-2">{["failed", "expired", "pending", "verified"].map((s) => <a key={s} href={`?status=${s}`} className={`chip px-4 py-1.5 ${s === status ? "bg-date-700 text-cream" : ""}`}>{s}</a>)}</nav>
      <Table head={["Hotel", "Provider", "Room", "Dates", "Total", "Data", "Status", "Last verified"]}>
        {rows.map((r) => <tr key={r.id}><td className="px-3 py-2">{r.name_en}</td><td className="px-3 py-2">{r.provider_id}</td><td className="px-3 py-2 text-xs">{r.room_name}</td><td className="num px-3 py-2 text-xs">{r.check_in} → {r.check_out}</td><td className="num px-3 py-2">{r.currency} {Math.round(r.total_price)}</td><td className="px-3 py-2"><Pill v={r.data_status} /></td><td className="px-3 py-2"><Pill v={r.verify_status} /></td><td className="px-3 py-2 text-xs">{dt(r.last_verified_at)}</td></tr>)}
      </Table>
      {!rows.length && <p className="text-sm text-muted">No {status} offers.</p>}
    </div>
  );
}
