import { formatDateTime } from "@/lib/util/format";

export const dt = (v: unknown) => (v ? formatDateTime(v instanceof Date ? v : String(v), "en") : "—");

export function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "ok" | "warn" | "bad" }) {
  return (
    <div className="card p-4">
      <p className="label">{label}</p>
      <p className={`num mt-1 text-2xl font-semibold ${tone === "bad" ? "text-red-700" : tone === "warn" ? "text-amber-700" : tone === "ok" ? "text-emerald-700" : "text-date-700"}`}>{value}</p>
    </div>
  );
}

const TONE: Record<string, string> = {
  success: "bg-emerald-50 text-emerald-800", active: "bg-emerald-50 text-emerald-800", approved: "bg-emerald-50 text-emerald-800", verified: "bg-emerald-50 text-emerald-800", scheduled: "bg-emerald-50 text-emerald-800",
  partial: "bg-amber-50 text-amber-800", pending: "bg-amber-50 text-amber-800", rate_limited: "bg-amber-50 text-amber-800", postponed: "bg-amber-50 text-amber-800", running: "bg-sky-50 text-sky-800", warn: "bg-amber-50 text-amber-800",
  failed: "bg-red-50 text-red-800", error: "bg-red-50 text-red-800", cancelled: "bg-red-50 text-red-800", rejected: "bg-red-50 text-red-800",
};
export function Pill({ v }: { v: string | null | undefined }) {
  if (!v) return <span className="text-muted">—</span>;
  return <span className={`badge ${TONE[v] ?? "bg-stone-100 text-stone-700"}`}>{v.replaceAll("_", " ")}</span>;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-line bg-sand-50 text-xs text-muted"><tr>{head.map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Flash({ msg }: { msg?: string | string[] }) {
  const m = Array.isArray(msg) ? msg[0] : msg;
  return m ? <p role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{m}</p> : null;
}

export function H1({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return <div className="mb-6"><h1 className="text-4xl font-semibold text-date-700">{children}</h1>{sub && <p className="text-sm text-muted">{sub}</p>}</div>;
}
