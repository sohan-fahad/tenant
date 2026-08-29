import type { LayoutServerLoad } from './$types';

/**
 * The auth group no longer blanket-redirects signed-in users — /verify-email and
 * /reset-password must stay reachable mid-session. Per-page loads handle the
 * "already signed in" redirects for /login and /signup instead.
 *
 * `googleEnabled` is derived from the presence of the Google OAuth credentials so
 * the "Continue with Google" button only appears when it will actually work.
 */
export const load: LayoutServerLoad = async (event) => {
	const env = event.platform?.env;
	const googleEnabled = Boolean(env?.GOOGLE_CLIENT_ID && env?.GOOGLE_CLIENT_SECRET);
	return { googleEnabled };
};
