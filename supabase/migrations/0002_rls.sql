-- Lock every table down for the public Supabase REST API (anon / authenticated roles).
-- NUZHA reads and writes only from server code using DATABASE_URL, so no public policies are needed.
-- Skipped automatically in local demo mode (PGlite has no Supabase roles).
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;
