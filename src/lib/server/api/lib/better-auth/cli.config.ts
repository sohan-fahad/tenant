import { drizzle } from 'drizzle-orm/d1';
import type { D1Database } from '@cloudflare/workers-types';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { betterAuth } from 'better-auth';
import { organization } from 'better-auth/plugins';
import { betterAuthOptions } from './options';

/**
 * Schema-generation target for `pnpm auth:gen`. The D1 binding is a stub because
 * the Better Auth CLI only reads the config's shape, it never opens a connection.
 *
 * NOTE: the organization / member / invitation tables and `sessions.active_organization_id`
 * are hand-maintained in the Drizzle schema (organization.schema.ts + better-auth.schema.ts)
 * so migrations stay deterministic without a network round-trip to the Better Auth CLI.
 * The plugin is listed here only so a manual `auth:gen` would emit a matching shape.
 */
export const auth = betterAuth({
	...betterAuthOptions,
	plugins: [organization()],
	database: drizzleAdapter(drizzle({} as D1Database), { provider: 'sqlite' })
});
