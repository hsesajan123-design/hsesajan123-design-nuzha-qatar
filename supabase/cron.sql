-- ════════════════════════════════════════════════════════════════════
-- NUZHA QATAR – precise scheduled jobs with Supabase pg_cron + pg_net
-- Run once in the Supabase SQL editor AFTER deploying the site.
-- Replace <SITE_URL> and <CRON_SECRET> first (same value as the CRON_SECRET env var).
-- pg_cron on Supabase runs in UTC. Qatar (Asia/Qatar) is UTC+03:00 with no daylight saving:
--   00:00 Qatar = 21:00 UTC (previous day)   12:00 Qatar = 09:00 UTC
-- ════════════════════════════════════════════════════════════════════
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Hotel information + price sync at 00:00 Qatar time
select cron.schedule('nuzha-hotel-sync-0000-qatar', '0 21 * * *', $$
  select net.http_post(
    url := '<SITE_URL>/api/cron/hotel-sync',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>', 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 290000
  );
$$);

-- Hotel information + price sync at 12:00 Qatar time
select cron.schedule('nuzha-hotel-sync-1200-qatar', '0 9 * * *', $$
  select net.http_post(
    url := '<SITE_URL>/api/cron/hotel-sync',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>', 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 290000
  );
$$);

-- Event sources: checked every 6 hours; each source is only fetched when its own
-- refresh_hours (default 24) has elapsed, so every source is checked at least daily.
select cron.schedule('nuzha-event-sync', '0 */6 * * *', $$
  select net.http_post(
    url := '<SITE_URL>/api/cron/event-sync',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>', 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 290000
  );
$$);

-- Inspect:   select * from cron.job;   select * from cron.job_run_details order by start_time desc limit 20;
-- Remove:    select cron.unschedule('nuzha-hotel-sync-0000-qatar');
