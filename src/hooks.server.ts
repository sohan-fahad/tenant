import 'reflect-metadata';
import { error, type Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { app as apiApp } from '$lib/server/api/app.module';
import { createAuth } from '$lib/server/api/lib/better-auth/config';

const API_PREFIX = '/api';

/**
 * Paths under /api that SvelteKit still owns.
 *
 * The thermal-printer endpoint talks to a local USB/network printer through a
 * Node-only driver, so it cannot move into the Workers-targeted Hono app.
 */
const SVELTEKIT_OWNED_API_PATHS = ['/api/print/'];

/**
 * Mounts the @wilt/core Hono app in-process under /api.
 *
 * Every feature now lives in `lib/server/api/modules`, so the Hono response is
 * returned unconditionally — the `x-api-unhandled` fall-through that kept the
 * old `src/routes/api/**` endpoints alive during the migration is gone, and a
 * 404 from here is a genuine 404 rather than "no route".
 */
const apiHandle: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;
	if (pathname !== API_PREFIX && !pathname.startsWith(`${API_PREFIX}/`)) {
		return resolve(event);
	}

	if (SVELTEKIT_OWNED_API_PATHS.some((prefix) => pathname.startsWith(prefix))) {
		return resolve(event);
	}

	const backendUrl = new URL(event.request.url);
	backendUrl.pathname = backendUrl.pathname.slice(API_PREFIX.length) || '/';

	// The cast bridges SvelteKit's DOM `Request` and workers-types'
	// `Request<CfHostMetadata, Cf>`, which describe the same runtime object with
	// incompatible `cf` typings.
	const backendRequest = new Request(backendUrl, event.request as RequestInit);
	return apiApp.fetch(backendRequest, event.platform?.env, event.platform?.ctx);
};

/**
 * Populates `locals.session` / `locals.user` for the SvelteKit-owned endpoints
 * that still need an auth gate (the R2 file proxy and the thermal-printer
 * route). Everything else authenticates through the Hono API. The Better Auth
 * instance is the same one the API uses (`lib/better-auth/config`), so there is
 * a single session source of truth; the `/api/auth/*` routes themselves are
 * served by the Hono app via `apiHandle`.
 */
const localsHandle: Handle = async ({ event, resolve }) => {
	const platformEnv = event.platform?.env;
	if (!platformEnv?.DB) {
		// No D1 binding available (e.g. running plain `vite dev` without wrangler
		// platform proxy). Fail loudly instead of silently breaking auth.
		error(
			500,
			'Database binding (DB) is not available. Run with `wrangler` or enable the platform proxy.'
		);
	}

	const auth = createAuth(platformEnv, event.url.origin);
	const session = await auth.api.getSession({ headers: event.request.headers });
	event.locals.session = session?.session ?? null;
	event.locals.user = (session?.user as App.Locals['user']) ?? null;

	return resolve(event);
};

export const handle: Handle = sequence(apiHandle, localsHandle);
