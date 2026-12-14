import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { getOffer } from "@/lib/hotels/queries";
import { PROVIDER_BY_ID } from "@/lib/providers";
import { isAllowedRedirect } from "@/lib/providers/links";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";
import { storeOffers } from "@/lib/sync/hotels";

/**
 * "View Deal": re-checks the offer with the provider when the provider supports it, records the click,
 * then redirects to the provider's own site (bookings are never completed on NUZHA).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/go/[offerId]">) {
  if (!rateLimit(`go:${clientIp(req.headers)}`, 60, 60_000)) return new NextResponse("Too many requests", { status: 429 });
  const { offerId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(offerId)) return new NextResponse("Not found", { status: 404 });
  const offer = await getOffer(offerId);
  if (!offer) return new NextResponse("Offer not found", { status: 404 });
  const db = await getDb();
  let url = offer.booking_url;

  if (offer.data_status === "live") {
    const ref = await db.query<{ provider_id: string; external_id: string }>(`select provider_id, external_id from hotel_provider_refs where hotel_id = $1`, [offer.hotel_id]);
    const adapterRef = ref.find((r) => PROVIDER_BY_ID[r.provider_id]?.recheckOffer && (r.provider_id === offer.provider_id || (r.provider_id === "expedia" && offer.provider_id === "hotelscom")));
    const adapter = adapterRef && PROVIDER_BY_ID[adapterRef.provider_id];
    if (adapter?.recheckOffer && adapter.isConfigured(process.env)) {
      const q = { checkIn: offer.check_in, checkOut: offer.check_out, adults: offer.adults, children: offer.children, rooms: offer.rooms };
      try {
        const fresh = await Promise.race([
          adapter.recheckOffer({ env: process.env, fetch, areas: [] }, adapterRef!.external_id, q, {
            externalId: adapterRef!.external_id, roomCode: offer.room_code as never, roomName: offer.room_name, mealPlan: offer.meal_plan as never, cancellation: offer.cancellation as never,
            basePrice: offer.base_price, taxesFees: offer.taxes_fees, totalPrice: offer.total_price, currency: offer.currency, bookingUrl: offer.booking_url, availability: offer.availability as never,
          }),
          new Promise<null>((r) => setTimeout(() => r(null), 4000)),
        ]);
        if (fresh) {
          await storeOffers(db, adapter, [fresh], q, new Date());
          url = fresh.bookingUrl;
        }
      } catch {
        /* keep the stored URL; the visitor still reaches the provider who shows the real price */
      }
    }
  }
  if (!isAllowedRedirect(url)) return new NextResponse("Blocked redirect", { status: 400 });
  await db.query(`insert into outbound_clicks (offer_id, hotel_id, provider_id, kind) values ($1,$2,$3,'hotel_offer')`, [offer.id, offer.hotel_id, offer.provider_id]).catch(() => {});
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
