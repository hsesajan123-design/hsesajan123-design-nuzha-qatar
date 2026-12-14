import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isDemoMode } from "@/lib/providers";

export const dynamic = "force-dynamic";

/** Uptime probe: database reachable + last scheduled job results (no secrets). */
export async function GET() {
  try {
    const db = await getDb();
    const [h] = await db.query<{ finished_at: string | null; status: string }>(`select finished_at, status from hotel_sync_runs where status in ('success','partial') order by started_at desc limit 1`);
    const [e] = await db.query<{ finished_at: string | null; status: string }>(`select finished_at, status from event_sync_runs where status in ('success','partial') order by started_at desc limit 1`);
    return NextResponse.json({ ok: true, database: db.kind, demoMode: isDemoMode(), lastHotelSync: h ?? null, lastEventSync: e ?? null });
  } catch (err) {
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 503 });
  }
}
