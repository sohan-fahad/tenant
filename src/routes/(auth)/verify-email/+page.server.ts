import { redirect } from '@sveltejs/kit';
import { ROUTES } from '$lib/constants';
import type { PageServerLoad } from './$types';

/**
 * Reachable while signed-in-but-unverified. If the visitor is already verified
 * there is nothing to do here, so send them to the dashboard. The `email` query
 * param pre-fills the resend box after signup / a blocked login.
 */
export const load: PageServerLoad = async (event) => {
	if (event.locals.session && event.locals.user?.emailVerified) {
		redirect(302, ROUTES.APP.ORGANIZATION);
	}
	return { email: event.url.searchParams.get('email') ?? '' };
};
