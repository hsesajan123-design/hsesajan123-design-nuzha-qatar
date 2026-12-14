import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Database access.
 * - Production: DATABASE_URL (Supabase Postgres connection string) via the `postgres` driver.
 * - Demo / local: embedded PGlite (real Postgres compiled to WASM) seeded with clearly-labelled demo data.
 * Both use the same SQL schema in supabase/migrations.
 */
export interface Db {
  kind: "postgres" | "pglite";
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Run statements atomically. */
  tx<T>(fn: (q: Db["query"]) => Promise<T>): Promise<T>;
}

type GlobalWithDb = typeof globalThis & { __nuzhaDb?: Promise<Db> };
const g = globalThis as GlobalWithDb;

export function getDb(): Promise<Db> {
  if (!g.__nuzhaDb) {
    g.__nuzhaDb = (process.env.DATABASE_URL ? createPostgres(process.env.DATABASE_URL) : createPglite()).catch(
      (err) => {
        g.__nuzhaDb = undefined;
        throw err;
      },
    );
  }
  return g.__nuzhaDb;
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return db.query<T>(sql, params);
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

async function createPostgres(url: string): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    prepare: false, // required for Supabase's transaction pooler (port 6543)
    idle_timeout: 20,
    types: { numeric: { to: 1700, from: [1700], serialize: String, parse: Number } } as never,
  });
  const run = async <T,>(client: typeof sql, text: string, params: unknown[] = []) =>
    (await client.unsafe(text, params as never[])) as unknown as T[];
  const db: Db = {
    kind: "postgres",
    query: (text, params) => run(sql, text, params),
    tx: async (fn) =>
      (await sql.begin(async (trx) => fn((text, params) => run(trx as unknown as typeof sql, text, params)))) as never,
  };
  // First start on a fresh database (e.g. after pasting supabase/setup.sql): create the owner from
  // ADMIN_EMAIL / ADMIN_PASSWORD. Never touches existing admin accounts.
  try {
    const admins = await db.query<{ n: number }>("select count(*)::int as n from admin_users");
    if (admins[0]?.n === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const { ensureAdminFromEnv } = await import("./seed");
      await ensureAdminFromEnv(db, false);
    }
  } catch (err) {
    console.error("[db] admin bootstrap skipped:", err);
  }
  return db;
}

async function createPglite(): Promise<Db> {
  const { PGlite, types } = await import("@electric-sql/pglite");
  const dataDir = process.env.DEMO_DB_DIR || (process.env.VERCEL ? undefined : path.join(process.cwd(), ".nuzha-demo-db"));
  const pg = await PGlite.create(dataDir, { parsers: { [types.NUMERIC]: (v: string) => Number(v) } });
  const runQ = async <T,>(client: { query: typeof pg.query }, text: string, params: unknown[] = []) => {
    if (params.length === 0 && text.includes(";") && /;\s*\S/.test(text)) {
      await (client as typeof pg).exec(text);
      return [] as T[];
    }
    const res = await client.query<T>(text, params);
    return res.rows;
  };
  const db: Db = {
    kind: "pglite",
    query: (text, params) => runQ(pg, text, params),
    tx: (fn) => pg.transaction((t) => fn((text, params) => runQ(t as never, text, params))),
  };
  const existing = await db.query<{ n: number }>(
    "select count(*)::int as n from information_schema.tables where table_name = 'hotels'",
  );
  if (existing[0]?.n === 0) {
    const schema = readFileSync(path.join(process.cwd(), "supabase/migrations/0001_init.sql"), "utf8");
    await pg.exec(schema);
    const { seedDatabase, seedDemoHotels } = await import("./seed");
    await seedDatabase(db, { demo: true });
    await seedDemoHotels(db);
  }
  return db;
}
