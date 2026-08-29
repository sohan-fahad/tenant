export const ROUTES = {
	HOME: '/',
	AUTH: {
		LOGIN: '/login',
		SIGNUP: '/signup',
		VERIFY_EMAIL: '/verify-email',
		FORGOT_PASSWORD: '/forgot-password',
		RESET_PASSWORD: '/reset-password',
		ACCEPT_INVITE: '/accept-invite'
	},
	APP: {
		// Entry point for the authenticated area. It resolves to the caller's
		// active workspace, or shows the "create your first organization" flow when
		// they have none.
		ORGANIZATION: '/organization',
		// The authenticated app is scoped to an organization slug: `/acme`,
		// `/acme/members`, … Each helper builds the path for a given workspace.
		dashboard: (slug: string) => `/${slug}`,
		members: (slug: string) => `/${slug}/members`,
		roles: (slug: string) => `/${slug}/roles`,
		settings: (slug: string) => `/${slug}/settings`
	}
} as const;
