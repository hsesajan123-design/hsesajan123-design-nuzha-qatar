import { NextResponse, type NextRequest } from "next/server";
import { LINK_PROVIDERS, providerSearchUrl, type LinkProviderId } from "@/lib/providers/links";
import { getDb } from "@/lib/db";
import { isIsoDate } from "@/lib/util/time";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

/** Redirect to a provider's own search page with dates/occupancy preserved (and our affiliate id). */
export async function GET(req: NextRequest) {
  if (!rateLimit(`out:${clientIp(req.headers)}`, 60, 60_000)) return new NextResponse("Too many requests", { status: 429 });
  const sp = req.nextUrl.searchParams;
  const p = sp.get("p") as LinkProviderId;
  if (!LINK_PROVIDERS.some((x) => x.id === p)) return new NextResponse("Unknown provider", { status: 400 });
  const checkIn = sp.get("checkin");
  const checkOut = sp.get("checkout");
  if (!isIsoDate(checkIn) || !isIsoDate(checkOut) || checkOut <= checkIn) return new NextResponse("Invalid dates", { status: 400 });
  const n = (k: string, d: number, max: number) => Math.min(max, Math.max(k === "children" ? 0 : 1, Number.parseInt(sp.get(k) ?? "", 10) || d));
  const term = (sp.get("term") ?? "Doha, Qatar").slice(0, 120);
  const url = providerSearchUrl(p, term, { checkIn, checkOut, adults: n("adults", 2, 30), children: n("children", 0, 10), rooms: n("rooms", 1, 10) });
  try {
    const db = await getDb();
    await db.query(`insert into outbound_clicks (provider_id, kind) values ($1,'provider_search')`, [p]);
  } catch {
    /* analytics must never block the visitor */
  }
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
