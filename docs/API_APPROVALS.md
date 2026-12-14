# Outstanding approvals and accounts

Nothing below is connected yet. Until each item is approved and configured, the site shows clearly
labelled **demo** prices and links visitors to each provider's own search page with their dates and guests.
Programme terms, fees and eligibility change – confirm on each official page before applying.

| # | Provider / service | What it unlocks in NUZHA | Where to apply | Env vars |
|---|---|---|---|---|
| 1 | **Booking.com Affiliate Partner Programme → Demand API** | Live Booking.com prices, rooms, policies; commission on bookings | <https://www.booking.com/affiliate-program/v2/index.html>, API docs <https://developers.booking.com/demand/docs> | `BOOKING_AFFILIATE_ID`, `BOOKING_API_TOKEN` |
| 2 | **Expedia Group – Rapid API** | Live Expedia and Hotels.com prices and content (one integration covers both) | <https://partner.expediagroup.com>, docs <https://developers.expediagroup.com/docs/products/rapid> | `EXPEDIA_RAPID_KEY`, `EXPEDIA_RAPID_SECRET` |
| 3 | **Expedia Group affiliate programme** (optional) | Commission tracking on Expedia / Hotels.com search links | <https://affiliates.expediagroup.com> | `EXPEDIA_AFFILIATE_ID`, `HOTELSCOM_AFFILIATE_ID` |
| 4 | **Agoda Partners – Affiliate Lite API** | Live Agoda prices; commission | <https://partners.agoda.com> | `AGODA_SITE_ID`, `AGODA_API_KEY` |
| 5 | **Trip.com Affiliate Programme** | Commission tracking on Trip.com links (no price API is integrated) | <https://www.trip.com/affiliate> | `TRIPCOM_ALLIANCE_ID`, `TRIPCOM_SID` |
| 6 | **Event data permissions** – Visit Qatar, Qatar Calendar, Qatar Museums, Katara, QNCC, DECC, Lusail International Circuit, QFA/QSL | Automatic event import (ICS / RSS / JSON feeds) | Contact each organisation's media / partnerships team and ask for a feed or written permission | Added per source in Admin → Event sources |
| 7 | **Map tile provider** (MapTiler, Stadia, Mapbox…) | Production-grade map tiles | Provider website (free tiers exist) | `NEXT_PUBLIC_MAP_TILE_URL` |
| 8 | **Photography licence** | Real hotel / destination photos (current site uses original illustrations) | Provider content APIs (Booking/Expedia/Agoda supply hotel images under their terms), Visit Qatar media library, or stock licences | – |
| 9 | **Domain + Vercel + Supabase accounts** | Hosting and database | vercel.com, supabase.com | see DEPLOYMENT.md |

## Notes

- Booking.com, Expedia and Agoda usually review the live website before granting API access, so deploy the
  demo site first (it already contains the privacy policy, terms and affiliate disclosure they look for).
- Each provider limits how often prices may be refreshed. The sync respects a per-provider minimum interval
  (`min_refresh_hours`, editable in the database) and refreshes at most 12 tracked date windows per run.
- Prices are compared only when they are for the same room type, meal plan, cancellation terms, dates and
  guests, and only offers verified in the last 13 hours are highlighted as lowest.
- No scraping is used anywhere. If a provider is not approved, NUZHA only links to its public search page.
