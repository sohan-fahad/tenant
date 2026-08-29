import type { PageServerLoad } from './$types';

// Public landing at `/` — reachable by everyone, including signed-in users
// (so the app logo/home link always works). CTAs adapt to the session below.
export const load: PageServerLoad = async (event) => {
	// `origin` lets the landing page build absolute og:image / og:url tags that
	// social crawlers require, without hardcoding a domain. `githubUrl` comes from
	// the GITHUB_URL var (wrangler.jsonc) — empty hides the landing "GitHub" link.
	return {
		isAuthenticated: !!event.locals.session,
		origin: event.url.origin,
		githubUrl: event.platform?.env?.GITHUB_URL ?? ''
	};
};
