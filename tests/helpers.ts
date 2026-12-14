import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite, types } from "@electric-sql/pglite";
import type { Db } from "@/lib/db";

/** Fresh in-memory Postgres with the production schema. */
export async function testDb(): Promise<Db> {
  const pg = await PGlite.create(undefined, { parsers: { [types.NUMERIC]: (v: string) => Number(v) } });
  await pg.exec(readFileSync(path.join(__dirname, "../supabase/migrations/0001_init.sql"), "utf8"));
  const run = async <T,>(c: { query: typeof pg.query }, t: string, p: unknown[] = []) => (await c.query<T>(t, p)).rows;
  return {
    kind: "pglite",
    query: (t, p) => run(pg, t, p),
    tx: (fn) => pg.transaction((tx) => fn((t, p) => run(tx as never, t, p))),
  };
}
