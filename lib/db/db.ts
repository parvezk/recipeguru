import { config } from "dotenv";
// Loads .env.local when running scripts locally (vercel env pull writes DATABASE_URL there).
config({ path: ".env.local" });

import { attachDatabasePool } from "@vercel/functions";
import { ClientBase, Pool } from "pg";

import { createAuroraPool } from "./aurora";
import { requireEnv } from "./env";

// Which database to use. Neon is the default; "aurora" switches back to the
// original Aurora + IAM auth setup kept in ./aurora.ts as a backup.
export const provider = process.env.DB_PROVIDER === "aurora" ? "aurora" : "neon";
export const providerLabel = provider === "aurora" ? "Aurora PostgreSQL (IAM Auth)" : "Neon PostgreSQL";

function createNeonPool() {
  // Neon (via the Vercel Marketplace integration) provides DATABASE_URL.
  // It already includes sslmode=require, so no separate SSL settings are needed.
  const connectionString = requireEnv("DATABASE_URL");
  const url = new URL(connectionString);
  const pool = new Pool({ connectionString, max: 20 });
  return { pool, host: url.hostname, database: url.pathname.replace(/^\//, "") };
}

const { pool, host, database } = provider === "aurora" ? createAuroraPool() : createNeonPool();

// attachDatabasePool closes idle connections before a Vercel Function suspends.
attachDatabasePool(pool);

export function connectionInfo() {
  return { host, database };
}

// Single query transaction.
export async function query(sql: string, args: unknown[]) {
  return pool.query(sql, args);
}

// Use it for multiple queries transaction.
export async function withConnection<T>(fn: (client: ClientBase) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
