import type { PageServerLoad } from './$types';

/**
 * Better Auth validates the emailed token server-side and redirects here with
 * `?token=<valid>` (or `?error=INVALID_TOKEN`). We just surface those to the page.
 */
export const load: PageServerLoad = async (event) => {
	const token = event.url.searchParams.get('token') ?? '';
	const tokenError = event.url.searchParams.get('error') !== null || !token;
	return { token, tokenError };
};
