import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";

type Query = (
  sql: string,
  params?: string[],
) => Promise<Record<string, unknown>[]>;
async function connect(): Promise<Query> {
  let query: Query;
  if (process.env.DATABASE_URL) {
    const db = postgres(process.env.DATABASE_URL, { max: 4, prepare: false });
    query = async (sql, params = []) =>
      Array.from(await db.unsafe(sql, params));
  } else {
    const db = new PGlite(process.env.PREPPAL_DATA_DIR || ".preppal");
    query = async (sql, params) =>
      (await db.query<Record<string, unknown>>(sql, params)).rows;
  }
  await query(`CREATE TABLE IF NOT EXISTS prep_accounts (
 id uuid PRIMARY KEY, username text UNIQUE NOT NULL, password_hash text NOT NULL,
 revision integer NOT NULL DEFAULT 0, snapshot jsonb NOT NULL)`);
  await query(`CREATE TABLE IF NOT EXISTS prep_sessions (
 digest text PRIMARY KEY, owner_id uuid NOT NULL REFERENCES prep_accounts(id) ON DELETE CASCADE,
 expires timestamptz NOT NULL DEFAULT now() + interval '30 days')`);
  await query(`CREATE TABLE IF NOT EXISTS prep_push (
 endpoint text PRIMARY KEY, session_digest text NOT NULL REFERENCES prep_sessions(digest) ON DELETE CASCADE,
 subscription jsonb NOT NULL, last_day text, retry_after timestamptz NOT NULL DEFAULT now())`);
  return query;
}
const state = globalThis as typeof globalThis & { prepDB?: Promise<Query> };
export function database() {
  return (state.prepDB ??= connect().catch((error) => {
    delete state.prepDB;
    throw error;
  }));
}
