import { env } from '$env/dynamic/public';

/**
 * Client-visible env. `API_BASE_URL` is only consulted during SSR — in the
 * browser HttpClient always talks to the same-origin `/api` mount (see
 * src/lib/services/htttp.service.ts).
 */
export const ENV = {
	MODE: env.PUBLIC_MODE ?? 'development',
	API_BASE_URL: env.PUBLIC_API_BASE_URL ?? '/api',
	BETTER_AUTH_URL: env.PUBLIC_BETTER_AUTH_URL
};
