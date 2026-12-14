import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { runEventSync } from "@/lib/sync/events";
import { isAuthorizedCron } from "@/lib/security/cron";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Scheduled event-source sync (each source honours its own refresh_hours; at least daily). */
async function handle(req: Request) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await getDb();
  const summary = await runEventSync(db, { trigger: "cron", initiatedBy: "scheduler" });
  return NextResponse.json(summary, { status: summary.status === "failed" ? 500 : 200 });
}
export const GET = handle;
export const POST = handle;
