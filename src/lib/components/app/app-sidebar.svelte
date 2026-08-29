<script lang="ts">
	// Workspace sidebar (shadcn-svelte `sidebar-07` block): the org switcher in the
	// header, slug-scoped nav in the middle, and the signed-in user menu in the
	// footer. All links are built for the organization currently in the URL.
	import type { ComponentProps } from 'svelte';
	import { page } from '$app/state';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { adminMenuItems } from '$lib/constants';
	import type { RoleSummary } from '$lib/models/entities';
	import OrgSwitcher from './org-switcher.svelte';
	import NavUser from './nav-user.svelte';

	type Org = { id: string; name: string; slug: string; logo: string | null };

	let {
		user,
		org,
		orgRole,
		ref = $bindable(null),
		collapsible = 'icon',
		...restProps
	}: {
		user: { name?: string | null; email: string; image?: string | null };
		org: Org;
		// `orgRole`, not `role`, so it doesn't collide with the ARIA `role`
		// attribute inherited from `Sidebar.Root`'s element props.
		orgRole: RoleSummary | null;
	} & ComponentProps<typeof Sidebar.Root> = $props();

	const menu = $derived(adminMenuItems(org.slug));

	function isActive(href: string) {
		const path = page.url.pathname;
		const matches = (h: string) => path === h || path.startsWith(h + '/');
		if (!matches(href)) return false;
		// Only the most specific matching item stays active, so the overview link
		// (`/[slug]`) doesn't also highlight while on `/[slug]/members`.
		const current = menu
			.map((item) => item.href)
			.filter(matches)
			.reduce((best, h) => (h.length > best.length ? h : best), '');
		return href === current;
	}
</script>

<Sidebar.Root bind:ref {collapsible} {...restProps}>
	<Sidebar.Header>
		<OrgSwitcher {org} role={orgRole} />
	</Sidebar.Header>
	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupLabel>Workspace</Sidebar.GroupLabel>
			<Sidebar.Menu>
				{#each menu as item (item.href)}
					<Sidebar.MenuItem>
						<Sidebar.MenuButton isActive={isActive(item.href)} tooltipContent={item.label}>
							{#snippet child({ props })}
								<a href={item.href} {...props}>
									<item.icon />
									<span>{item.label}</span>
								</a>
							{/snippet}
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				{/each}
			</Sidebar.Menu>
		</Sidebar.Group>
	</Sidebar.Content>
	<Sidebar.Footer>
		<NavUser {user} settingsHref={menu[menu.length - 1].href} />
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>
