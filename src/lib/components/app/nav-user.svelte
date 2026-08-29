<script lang="ts">
	// Sidebar footer user menu (sidebar-07 nav-user slot), wired to the signed-in
	// user and the real sign-out flow.
	import { BadgeCheck, ChevronsUpDown, LogOut } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { useSidebar } from '$lib/components/ui/sidebar';
	import { ROUTES } from '$lib/constants';
	import { signOut } from '$lib/client/auth';

	let {
		user,
		settingsHref
	}: {
		user: { name?: string | null; email: string; image?: string | null };
		settingsHref: string;
	} = $props();

	const sidebar = useSidebar();
	const displayName = $derived(user.name?.trim() || user.email);

	function initials(value: string) {
		return (
			value
				.trim()
				.split(/\s+/)
				.slice(0, 2)
				.map((w) => w[0])
				.join('')
				.toUpperCase() || 'U'
		);
	}

	async function logout() {
		await signOut();
		await goto(ROUTES.AUTH.LOGIN);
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
							{#if user.image}<Avatar.Image src={user.image} alt={displayName} />{/if}
							<Avatar.Fallback class="rounded-lg">{initials(displayName)}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-start text-sm leading-tight">
							<span class="truncate font-medium">{displayName}</span>
							<span class="truncate text-xs text-muted-foreground">{user.email}</span>
						</div>
						<ChevronsUpDown class="ms-auto size-4" />
					</Sidebar.MenuButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content
				class="w-(--bits-dropdown-menu-anchor-width) min-w-56 rounded-lg"
				side={sidebar.isMobile ? 'bottom' : 'right'}
				align="end"
				sideOffset={4}
			>
				<DropdownMenu.Label class="p-0 font-normal">
					<div class="flex items-center gap-2 px-1 py-1.5 text-start text-sm">
						<Avatar.Root class="size-8 rounded-lg">
							{#if user.image}<Avatar.Image src={user.image} alt={displayName} />{/if}
							<Avatar.Fallback class="rounded-lg">{initials(displayName)}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-start text-sm leading-tight">
							<span class="truncate font-medium">{displayName}</span>
							<span class="truncate text-xs text-muted-foreground">{user.email}</span>
						</div>
					</div>
				</DropdownMenu.Label>
				<DropdownMenu.Separator />
				<DropdownMenu.Item>
					{#snippet child({ props })}
						<a href={settingsHref} {...props}>
							<BadgeCheck />
							Organization settings
						</a>
					{/snippet}
				</DropdownMenu.Item>
				<DropdownMenu.Separator />
				<DropdownMenu.Item onclick={logout}>
					<LogOut />
					Log out
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</Sidebar.MenuItem>
</Sidebar.Menu>
