import { redirect } from '@sveltejs/kit';
import { ROUTES } from '$lib/constants';
import type { LayoutServerLoad } from './$types';

/**
 * Gate for the whole authenticated app group: a session is required, and the
 * email must be verified. Google sign-ins are already `emailVerified`, so only
 * unverified email/password accounts get bounced to the verify-email screen.
 */
export const load: LayoutServerLoad = async (event) => {
	if (!event.locals.session || !event.locals.user) {
		redirect(302, ROUTES.AUTH.LOGIN);
	}
	if (!event.locals.user.emailVerified) {
		redirect(302, ROUTES.AUTH.VERIFY_EMAIL);
	}
	return {
		user: event.locals.user,
		session: event.locals.session
	};
};
