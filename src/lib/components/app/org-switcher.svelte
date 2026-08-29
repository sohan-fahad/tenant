<script lang="ts">
	// Organization switcher rendered as the sidebar header. The active workspace
	// comes straight from the route (`org`/`role` props from the `[slug]` layout),
	// so it never flashes; the dropdown lists every membership and switching is a
	// plain navigation to `/[slug]` — the workspace layout activates it.
	import { onMount } from 'svelte';
	import { Check, ChevronsUpDown, Plus, Settings } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { useSidebar } from '$lib/components/ui/sidebar';
	import { ROUTES } from '$lib/constants';
	import { OrganizationApiService } from '$lib/services/apis';
	import type { MembershipSummaryEntity, RoleSummary } from '$lib/models/entities';
	import CreateOrgDialog from './create-org-dialog.svelte';

	type Org = { name: string; slug: string; logo: string | null };

	let { org, role }: { org: Org; role: RoleSummary | null } = $props();

	const sidebar = useSidebar();

	let memberships = $state<MembershipSummaryEntity[]>([]);
	let createOpen = $state(false);

	function initials(nameValue: string) {
		return (
			nameValue
				.trim()
				.split(/\s+/)
				.slice(0, 2)
				.map((w) => w[0])
				.join('')
				.toUpperCase() || 'OR'
		);
	}

	onMount(load);

	async function load() {
		try {
			const res = await OrganizationApiService.listMine();
			if (res.success) memberships = res.data;
		} catch {
			/* the shell should not break if this fails; the page surfaces errors */
		}
	}

	function open(slug: string) {
		if (slug === org.slug) return;
		goto(ROUTES.APP.dashboard(slug));
	}
</script>

<Sidebar.Menu>
	<Sidebar.MenuItem>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Sidebar.MenuButton
						{...props}
						size="lg"
						class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
					>
						<Avatar.Root class="size-8 rounded-lg">
							{#if org.logo}
								<Avatar.Image src={org.logo} alt={org.name} class="rounded-lg" />
							{/if}
							<Avatar.Fallback class="rounded-lg text-xs">{initials(org.name)}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-start text-sm leading-tight">
							<span class="truncate font-medium">{org.name}</span>
							{#if role?.name}
								<span class="truncate text-xs text-muted-foreground">{role.name}</span>
							{/if}
						</div>
						<ChevronsUpDown class="ms-auto" />
					</Sidebar.MenuButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content
				class="w-(--bits-dropdown-menu-anchor-width) min-w-56 rounded-lg"
				align="start"
				side={sidebar.isMobile ? 'bottom' : 'right'}
				sideOffset={4}
			>
				<DropdownMenu.Label class="text-xs text-muted-foreground">Organizations</DropdownMenu.Label>
				{#each memberships as m (m.id)}
					<DropdownMenu.Item onclick={() => open(m.slug)} class="gap-2 p-2">
						<Avatar.Root class="size-6 rounded-md">
							{#if m.logo}<Avatar.Image src={m.logo} alt={m.name} class="rounded-md" />{/if}
							<Avatar.Fallback class="rounded-md text-[10px]">{initials(m.name)}</Avatar.Fallback>
						</Avatar.Root>
						<span class="flex-1 truncate">{m.name}</span>
						{#if m.slug === org.slug}<Check class="size-4 shrink-0" />{/if}
					</DropdownMenu.Item>
				{/each}
				<DropdownMenu.Separator />
				<DropdownMenu.Item class="gap-2 p-2" onclick={() => (createOpen = true)}>
					<div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
						<Plus class="size-4" />
					</div>
					<div class="font-medium text-muted-foreground">Create organization</div>
				</DropdownMenu.Item>
				<DropdownMenu.Item class="gap-2 p-2">
					{#snippet child({ props })}
						<a href={ROUTES.APP.settings(org.slug)} {...props}>
							<div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
								<Settings class="size-4" />
							</div>
							<div class="text-muted-foreground">Organization settings</div>
						</a>
					{/snippet}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</Sidebar.MenuItem>
</Sidebar.Menu>

<CreateOrgDialog bind:open={createOpen} onCreated={load} />
