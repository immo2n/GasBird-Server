import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Missing DATABASE_URL environment variable');
}

// Optional SSL: set PGSSL=require for managed providers like Neon, RDS, etc.
// For a self-hosted Postgres on a private network, leave it unset.
const ssl =
  process.env.PGSSL === 'require' || process.env.PGSSL === 'true'
    ? { rejectUnauthorized: false }
    : undefined;

const globalKey = '__gasbirdPgPool__';

// Reuse a single pool across hot-reloads in dev and across serverless
// invocations on the same warm instance.
export const pool =
  globalThis[globalKey] ||
  new Pool({
    connectionString,
    ssl,
    max: Number(process.env.PG_POOL_MAX || 10),
    idleTimeoutMillis: 30_000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis[globalKey] = pool;
}

export function query(text, params) {
  return pool.query(text, params);
}
