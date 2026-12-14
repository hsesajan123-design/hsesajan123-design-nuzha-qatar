# NUZHA QATAR – نُزْهَة قطر

**Discover. Compare. Escape.** · رحلتك تبدأ من هنا

A bilingual (English / Arabic, full RTL) Qatar tourism and hotel price-comparison website.
Visitors compare hotel offers from Booking.com, Agoda, Expedia, Hotels.com and Trip.com, discover what's on
in Qatar, explore destinations and plan weekend getaways. Bookings always happen on the provider's site.

> **Status:** demo mode. The hotels in the price comparison are fictional samples marked "(Sample)", with
> demonstration prices labelled DEMO. Provider search links, destinations and venues are real.
> Live prices need the approvals in [docs/API_APPROVALS.md](docs/API_APPROVALS.md).

## Features

- **Hotels** – search by area, dates and guests, with filters for price, stars, rating, type, amenities and
  cancellation, plus sorting. Offers are compared like-for-like (same room, meal plan, cancellation, dates and
  guests). Each hotel shows two timestamps ("Hotel information updated" and "Price last verified") and a
  freshness label. *View Deal* redirects through an allow-listed, logged redirect.
- **NUZHA Best Value** – six recommendation categories, each with the reasons it was picked. Sponsored hotels
  are excluded from recommendations and labelled.
- **12-hour hotel sync** at 00:00 and 12:00 Asia/Qatar:
  - The sync adds new hotels, merges duplicates, never overwrites stored data with blanks, and expires stale offers.
  - Retries are controlled and failures are isolated per provider. A failure marks that provider's old prices
    as unverified rather than replacing them, and alerts the admin.
- **Events** – list and calendar views with filters (today, tomorrow, weekend, week, month, custom range,
  category, area, free/paid, family, indoor/outdoor).
  - *Find hotels for this event* pre-fills the dates.
  - Pages list hotels near Lusail Stadium, Katara, QNCC, DECC and Lusail International Circuit.
- **Daily event sync** from ICS, RSS and JSON feeds:
  - It detects new events, date changes, postponements, cancellations and events that vanish from a feed.
  - It marks past events as completed and keeps them as history.
  - It removes duplicates across sources and checks that links still work. Anything uncertain goes to admin review.
- **Explore Qatar** – 12 destinations, themed collections, 7 weekend getaways (itineraries, not bookings), an
  interactive map and a favourites planner.
- **Smart search** – plain-language queries in English and Arabic, such as "family hotels with pool under QAR 500"
  or "فعاليات مجانية هذا الأسبوع".
- **Admin dashboard** (`/en/admin`) – the overview, the sync monitor (run now, retry failed, history, logs),
  provider management, hotel, offer, event review, event-source, destination and user management. Roles are
  owner, editor and viewer.
- **SEO and security**:
  - SEO: sitemap, robots, hreflang, Open Graph images and JSON-LD.
  - Security headers include a CSP. Admin passwords are scrypt-hashed and sessions use signed httpOnly cookies.
  - Logins and redirects are rate-limited.
  - Cron endpoints require a secret, and provider credentials stay server-side.

## Quick start

```bash
npm ci
npm run dev   # http://localhost:3000
```

No database or keys are needed locally: an embedded Postgres (PGlite) is created and seeded automatically.
The demo admin login is `admin@nuzha.local` / `nuzha-demo-admin`, and it only exists in local development.

```bash
npm test            # sync engines, parsers, search, links, comparison (vitest)
npm run lint
npm run typecheck
npm run build
```

## Documentation

- [.env.example](.env.example) – every environment variable, explained
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) – Supabase, Vercel, scheduled jobs, going live
- [docs/API_APPROVALS.md](docs/API_APPROVALS.md) – provider and data approvals still needed
- `supabase/migrations/` – database schema (Postgres) · `supabase/cron.sql` – exact-time scheduler

## Project layout

```
src/app/[lang]/…        public pages (en / ar) and admin
src/app/api/…           cron, health, outbound redirects
src/lib/sync/           hotel + event sync engines
src/lib/providers/      provider adapters (demo, Booking, Expedia Rapid, Agoda, link-only Hotels.com/Trip.com)
src/lib/events/         feed parsers and event queries
src/lib/hotels/         comparison, freshness, Best Value scoring
src/lib/i18n/           English and Arabic dictionaries
scripts/db-setup.ts     production database setup (npm run db:setup)
tests/                  vitest suites
```
