import { defineConfig } from 'drizzle-kit';

// SQLite dialect for Cloudflare D1. Migrations are generated into ./migrations
// and applied with `wrangler d1 migrations apply <DB> [--local|--remote]`.
export default defineConfig({
	schema: './src/lib/server/api/database/schemas/index.ts',
	out: './migrations',
	dialect: 'sqlite',
	verbose: true,
	strict: true
});
