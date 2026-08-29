import type { Context, Next } from 'hono';
import { createAuth } from '@app/lib/better-auth/config';
import { UnauthorizedException } from '@app/common/exceptions/app-exceptions';
import type { AuthenticatedSession, AuthenticatedUser } from '@app/context';

function makeHeadersWithSessionFallback(c: Context): Headers {
	const headers = new Headers(c.req.raw.headers);
	const authHeader = c.req.header('Authorization');

	// Optional fallback: allow Bearer <session_token> for non-cookie clients
	if (authHeader?.startsWith('Bearer ') && !headers.get('cookie')) {
		const token = authHeader.slice(7).trim();
		if (token) headers.set('cookie', `better-auth.session_token=${token}`);
	}

	return headers;
}

/**
 * Populates `user`/`session`/`token` on the Hono context for every request.
 * Does NOT reject anonymous requests — that is `AuthGuard`'s job, so public
 * endpoints (form submit, login) can stay unguarded.
 */
export async function authMiddleware(c: Context, next: Next) {
	try {
		const auth = createAuth(c.env as CloudflareBindings, new URL(c.req.url).origin);
		const headers = makeHeadersWithSessionFallback(c);

		const result = await auth.api.getSession({ headers });

		if (result?.user && result?.session) {
			c.set('user', result.user as AuthenticatedUser);
			c.set('session', result.session as AuthenticatedSession);
			c.set('token', (result.session as { token?: string }).token);
		}
	} catch (error) {
		console.error('Auth middleware error:', error);
		throw new UnauthorizedException('Unauthorized access');
	}

	return next();
}
