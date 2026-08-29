import { LayoutDashboard, Users, ShieldCheck, Settings } from '@lucide/svelte';
import { ROUTES } from './route.constant';

/**
 * App-shell navigation for the authenticated area. The links are scoped to the
 * active organization's `slug`, so the sidebar always points at the workspace
 * currently in the URL.
 */
export function adminMenuItems(slug: string) {
	return [
		{ icon: LayoutDashboard, label: 'Overview', href: ROUTES.APP.dashboard(slug) },
		{ icon: Users, label: 'Members', href: ROUTES.APP.members(slug) },
		{ icon: ShieldCheck, label: 'Roles & permissions', href: ROUTES.APP.roles(slug) },
		{ icon: Settings, label: 'Settings', href: ROUTES.APP.settings(slug) }
	];
}

export type AdminMenuItem = ReturnType<typeof adminMenuItems>[number];
