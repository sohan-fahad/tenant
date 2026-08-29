/// <reference types="@cloudflare/workers-types" />
/// <reference path="../worker-configuration.d.ts" />
import type { Session, User } from 'better-auth';

declare global {
	namespace App {
		interface Locals {
			session: Session | null;
			user: User | null;
		}
		interface Platform {
			// Single source of truth, declared in the gitignored (generated)
			// worker-configuration.d.ts — `prepare` regenerates it on install, or
			// run `pnpm cf-typegen` by hand after editing wrangler.jsonc. The same
			// interface is what the Hono API layer types `c.env` as.
			env: CloudflareBindings;
			cf?: IncomingRequestCfProperties;
			ctx?: ExecutionContext;
		}
	}
}

export {};
