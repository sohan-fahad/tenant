import type { Context } from 'hono';

/**
 * Copy `Set-Cookie` headers produced by a `auth.api.*({ returnHeaders: true })`
 * call onto the outgoing Hono response. Needed because cookie caching is on: when
 * the organization plugin updates the active organization it re-issues the
 * session cookie, and that cookie must reach the browser or the change won't be
 * visible until the cache expires.
 */
export function forwardSetCookie(c: Context, headers: Headers): void {
	const cookies =
		typeof headers.getSetCookie === 'function'
			? headers.getSetCookie()
			: headers.get('set-cookie')
				? [headers.get('set-cookie') as string]
				: [];
	for (const cookie of cookies) {
		c.header('set-cookie', cookie, { append: true });
	}
}
