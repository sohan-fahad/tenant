import { drizzle } from 'drizzle-orm/d1';
import type { D1Database } from '@cloudflare/workers-types';
import type { BatchItem } from 'drizzle-orm/batch';
import * as schema from './schemas';

/**
 * Build a request-scoped Drizzle client over a Cloudflare D1 binding.
 * D1 is only reachable through the platform binding, so the client cannot be a
 * module-level singleton — it must be created per request.
 */
export function createDatabase(db: D1Database) {
	return drizzle(db, { schema });
}

export type Database = ReturnType<typeof createDatabase>;

// A single statement for `db.batch(...)`, and the non-empty tuple it expects.
export type BatchStmt = BatchItem<'sqlite'>;
export type BatchTuple = [BatchStmt, ...BatchStmt[]];

export { schema };
