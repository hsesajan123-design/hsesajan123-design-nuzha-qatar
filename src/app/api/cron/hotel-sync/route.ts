import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { runHotelSync } from "@/lib/sync/hotels";
import { isAuthorizedCron } from "@/lib/security/cron";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Scheduled hotel information + price sync: 00:00 and 12:00 Asia/Qatar (21:00 / 09:00 UTC). */
async function handle(req: Request) {
  if (!isAuthorizedCron(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await getDb();
  const summary = await runHotelSync(db, { trigger: "cron", initiatedBy: req.headers.get("user-agent")?.includes("vercel-cron") ? "vercel-cron" : "scheduler" });
  return NextResponse.json(summary, { status: summary.status === "failed" ? 500 : 200 });
}
export const GET = handle;
export const POST = handle;
