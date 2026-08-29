import type { PageServerLoad } from './$types';

/**
 * `/accept-invite?token=…` is intentionally outside the (app) group so a
 * logged-out invitee can reach it. The page decides whether to prompt sign in /
 * sign up or show the Accept button based on the session.
 */
export const load: PageServerLoad = async (event) => {
	return {
		token: event.url.searchParams.get('token') ?? '',
		isLoggedIn: Boolean(event.locals.session),
		email: event.locals.user?.email ?? ''
	};
};
