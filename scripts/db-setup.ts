/**
 * One-off database setup for production (Supabase / any Postgres):
 *   DATABASE_URL=postgres://... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:setup
 * Applies supabase/migrations/*.sql in order (idempotent), seeds reference data
 * (providers, amenities, categories, venues, event sources, destinations) and creates
 * the owner admin account. With DEMO_MODE not set to "false" it also seeds the clearly
 * labelled sample hotels and demo events.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import type { Db } from "../src/lib/db";
import { seedDatabase, seedDemoHotels } from "../src/lib/db/seed";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required (use the Supabase *session* connection string, port 5432, for setup).");
  const demo = process.env.DEMO_MODE !== "false";
  // Never create the local-development demo admin in a real database.
  (process.env as Record<string, string>).NODE_ENV = "production";
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {}, types: { numeric: { to: 1700, from: [1700], serialize: String, parse: Number } } as never });
  const run = async <T,>(c: typeof sql, text: string, params: unknown[] = []) => (await c.unsafe(text, params as never[])) as unknown as T[];
  const db: Db = {
    kind: "postgres",
    query: (t, p) => run(sql, t, p),
    tx: async (fn) => (await sql.begin(async (trx) => fn((t, p) => run(trx as unknown as typeof sql, t, p)))) as never,
  };

  const dir = path.join(process.cwd(), "supabase/migrations");
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    process.stdout.write(`Applying ${f} … `);
    await sql.unsafe(readFileSync(path.join(dir, f), "utf8"));
    console.log("ok");
  }
  console.log(`Seeding reference data (demo content: ${demo ? "yes" : "no"}) …`);
  await seedDatabase(db, { demo });
  if (demo) {
    const [{ n }] = await db.query<{ n: number }>(`select count(*)::int as n from hotels where is_demo`);
    if (n === 0) await seedDemoHotels(db);
  }
  const admins = await db.query<{ email: string; role: string }>(`select email, role from admin_users`);
  console.log(admins.length ? `Admin accounts: ${admins.map((a) => `${a.email} (${a.role})`).join(", ")}` : "No admin account yet – set ADMIN_EMAIL and ADMIN_PASSWORD and run again.");
  await sql.end();
  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
