import { redirect } from '@sveltejs/kit';
import { ROUTES } from '$lib/constants';
import type { PageServerLoad } from './$types';

/** Only allow same-site redirect targets (leading slash) to avoid open redirects. */
function safeRedirect(value: string | null): string {
	return value && value.startsWith('/') ? value : ROUTES.APP.ORGANIZATION;
}

export const load: PageServerLoad = async (event) => {
	const redirectTo = safeRedirect(event.url.searchParams.get('redirectTo'));
	if (event.locals.session) {
		redirect(302, redirectTo);
	}
	return { redirectTo };
};
