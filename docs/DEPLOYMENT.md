# Deploying NUZHA Qatar

Stack: Next.js 16 (App Router) on Vercel · Postgres on Supabase · scheduled jobs via Supabase pg_cron (precise) and Vercel Cron (backup).

## 1. Supabase (database)

1. Create a project at <https://supabase.com> (pick the region nearest Qatar).
2. **Project → Connect** and copy two connection strings:
   - *Session pooler / direct* (port 5432) – used once for setup.
   - *Transaction pooler* (port 6543) – used by the website as `DATABASE_URL`.
3. From your computer, in the project folder:

   ```bash
   npm ci
   DATABASE_URL="<session connection string>" \
   ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="<long password>" \
   DEMO_MODE=true npm run db:setup
   ```

   This applies `supabase/migrations/*.sql` (safe to re-run), turns on Row Level Security for every table
   (the site connects server-side only; the public anon key has no access), seeds providers, amenities,
   event categories, venues, event sources and the 12 destinations, and creates the owner admin.
   With `DEMO_MODE=true` it also loads the clearly-labelled sample hotels and demo events.
   Use `DEMO_MODE=false` for a clean live database.

## 2. Vercel (website)

1. Import the GitHub repository in Vercel (framework: Next.js, defaults are fine).
2. Add environment variables from `.env.example` – at minimum:
   `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL` (transaction pooler), `CRON_SECRET`, `ADMIN_SESSION_SECRET`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_MODE`.
3. Deploy. Check `https://<your-domain>/api/health` – it should say `"database":"postgres"`.
4. Sign in at `/en/admin` with the owner account.

Without `DATABASE_URL` the site still runs, using an in-memory demo database that is re-created on each
server cold start. That is fine for a preview, not for production (admin changes would be lost).

## 3. Scheduled jobs

| Job | Qatar time | UTC cron | Endpoint |
|---|---|---|---|
| Hotel sync | 00:00 | `0 21 * * *` | `/api/cron/hotel-sync` |
| Hotel sync | 12:00 | `0 9 * * *` | `/api/cron/hotel-sync` |
| Event sync | daily (pg_cron: every 6 h, each source obeys its own refresh interval) | `0 0 * * *` | `/api/cron/event-sync` |

- **Vercel Cron** (`vercel.json`) is configured automatically. On the Hobby plan Vercel runs each job once a day
  but only within the scheduled hour (up to ~59 minutes late), so it is a backup.
- **Supabase pg_cron** gives exact times. In Supabase → Database → Extensions enable `pg_cron` and `pg_net`,
  then open `supabase/cron.sql`, replace `<SITE_URL>` and `<CRON_SECRET>`, and run it in the SQL editor.
- Both may fire for the same slot: each run is recorded against its slot (e.g. `2026-12-15T00:00+03:00`)
  and a second call for the same slot is skipped, so the sync only executes once.
- Endpoints reject requests without `Authorization: Bearer <CRON_SECRET>`.
- Manual runs from **Admin → Sync** never block or replace the scheduled runs.

## 4. Going live with real prices

1. Get the approvals in [API_APPROVALS.md](./API_APPROVALS.md).
2. Add the provider credentials to Vercel and redeploy. Admin → Providers shows each provider as
   *active*, *not configured*, *link only* or *error*.
3. Run **Admin → Sync → Run hotel sync now** and check the results/logs. The live adapters are written
   against the providers' published documentation but **have not been tested against the real APIs**
   (no credentials yet) – expect small mapping fixes during each provider's certification.
4. Set `DEMO_MODE=false` and disable the *Demo* provider in Admin → Providers. Delete demo rows with:
   `delete from hotels where is_demo; delete from events where is_demo;`
5. Add real event feeds (ICS / RSS / JSON) in Admin → Event sources once you have permission to use them.

## 5. Map tiles

The map uses OpenStreetMap's public tiles by default, which are for light use only. For production, create a
key with a tile provider (MapTiler, Stadia Maps, Mapbox…) and set `NEXT_PUBLIC_MAP_TILE_URL`.

## 6. Local development

```bash
npm ci
npm run dev        # http://localhost:3000 – embedded demo database, demo admin admin@nuzha.local / nuzha-demo-admin
npm test           # 26 tests: sync engines, parsers, search, links, comparison
npm run lint && npm run typecheck && npm run build
```
