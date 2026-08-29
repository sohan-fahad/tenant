<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Users,
		Mail,
		ShieldCheck,
		ArrowUpRight,
		Settings,
		Globe,
		Briefcase,
		UsersRound
	} from '@lucide/svelte';
	import { page } from '$app/state';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { ROUTES } from '$lib/constants';
	import type { RoleSummary } from '$lib/models/entities';
	import type { DashboardState } from './dashboard.vm';
	import { DashboardVM } from './dashboard.vm';

	type Org = { name: string; slug: string; logo: string | null };

	let {
		user,
		org,
		role
	}: {
		user?: { name?: string; email?: string | null };
		org: Org;
		role: RoleSummary | null;
	} = $props();

	let view = $state<DashboardState>({ current: null });
	let loaded = $state(false);

	const detail = $derived(view.current);
	const profile = $derived(detail?.organization?.profile ?? {});
	const greetingName = $derived((user?.name || user?.email || 'there').split(' ')[0]);
	const initials = $derived(
		org.name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase() || 'OR'
	);
	const memberCount = $derived(detail?.memberCount ?? null);
	const pendingCount = $derived(detail?.pendingInvitationCount ?? null);
	const created = $derived(detail?.organization?.createdAt);

	const links = $derived([
		{
			href: ROUTES.APP.members(org.slug),
			icon: Users,
			title: 'Members & invitations',
			body: 'Invite teammates, change roles, revoke access.'
		},
		{
			href: ROUTES.APP.roles(org.slug),
			icon: ShieldCheck,
			title: 'Roles & permissions',
			body: 'Define who can do what across the workspace.'
		},
		{
			href: ROUTES.APP.settings(org.slug),
			icon: Settings,
			title: 'Organization settings',
			body: 'Profile, workspace URL, ownership and danger zone.'
		}
	]);

	onMount(() => {
		const subs = [
			DashboardVM.state$.subscribe((s) => (view = s)),
			DashboardVM.isLoading$.subscribe((v) => (loaded = !v))
		];
		DashboardVM.refresh();
		return () => subs.forEach((s) => s.unsubscribe());
	});

	function fmtDate(value?: string) {
		if (!value) return '—';
		return new Date(value).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	function stat(value: number | null) {
		return value === null ? '—' : String(value);
	}
</script>

<div class="mx-auto w-full max-w-4xl space-y-10 p-6 md:p-8">
	<!-- Identity -->
	<header class="flex flex-wrap items-start justify-between gap-4">
		<div class="flex items-center gap-4">
			<Avatar.Root class="size-14 rounded-xl after:rounded-xl">
				{#if org.logo}
					<Avatar.Image src={org.logo} alt={org.name} class="rounded-xl" />
				{/if}
				<Avatar.Fallback class="rounded-xl text-base font-medium">{initials}</Avatar.Fallback>
			</Avatar.Root>
			<div class="space-y-1">
				<div class="flex items-center gap-2.5">
					<h1 class="font-serif text-2xl leading-none tracking-tight">{org.name}</h1>
					{#if role?.name}<Badge variant="secondary" class="font-normal">{role.name}</Badge>{/if}
				</div>
				<p class="font-mono text-xs text-muted-foreground">{page.url.host}/{org.slug}</p>
			</div>
		</div>
		<Button href={ROUTES.APP.settings(org.slug)} variant="outline" size="sm">
			<Settings class="mr-1.5 size-4" /> Settings
		</Button>
	</header>

	<p class="text-sm text-muted-foreground">
		Welcome back, {greetingName}. Here's where {org.name} stands today.
	</p>

	<!-- At a glance — one strip, hairline-divided, not a row of look-alike cards. -->
	<section
		class="grid grid-cols-1 divide-y divide-border rounded-xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
		aria-busy={!loaded}
	>
		<div class="p-5">
			<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
				<Users class="size-3.5" /> Members
			</div>
			<div class="mt-2 font-serif text-3xl leading-none">{stat(memberCount)}</div>
		</div>
		<div class="p-5">
			<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
				<Mail class="size-3.5" /> Pending invites
			</div>
			<div class="mt-2 font-serif text-3xl leading-none">{stat(pendingCount)}</div>
		</div>
		<div class="p-5">
			<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
				<Briefcase class="size-3.5" /> Created
			</div>
			<div class="mt-2 font-serif text-lg leading-none">{fmtDate(created)}</div>
		</div>
	</section>

	<!-- Profile, only when there is something to show -->
	{#if profile.industry || profile.size || profile.website || profile.description}
		<section class="space-y-3">
			<h2 class="text-xs font-medium tracking-wide text-muted-foreground uppercase">Profile</h2>
			<dl class="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
				{#if profile.industry}
					<div class="flex items-center gap-2">
						<Briefcase class="size-4 text-muted-foreground" />
						<span>{profile.industry}</span>
					</div>
				{/if}
				{#if profile.size}
					<div class="flex items-center gap-2">
						<UsersRound class="size-4 text-muted-foreground" />
						<span>{profile.size} people</span>
					</div>
				{/if}
				{#if profile.website}
					<div class="flex items-center gap-2">
						<Globe class="size-4 text-muted-foreground" />
						<a
							href={profile.website}
							target="_blank"
							rel="noopener noreferrer"
							class="text-primary hover:underline">{profile.website}</a
						>
					</div>
				{/if}
				{#if profile.description}
					<p class="text-muted-foreground sm:col-span-2">{profile.description}</p>
				{/if}
			</dl>
		</section>
	{/if}

	<!-- Where to go next -->
	<section class="space-y-3">
		<h2 class="text-xs font-medium tracking-wide text-muted-foreground uppercase">Manage</h2>
		<div class="divide-y divide-border overflow-hidden rounded-xl border">
			{#each links as link (link.href)}
				<a
					href={link.href}
					class="group flex items-center gap-4 p-4 transition-colors hover:bg-accent/40"
				>
					<span
						class="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card text-muted-foreground group-hover:text-foreground"
					>
						<link.icon class="size-4" />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block text-sm font-medium">{link.title}</span>
						<span class="block truncate text-xs text-muted-foreground">{link.body}</span>
					</span>
					<ArrowUpRight
						class="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
					/>
				</a>
			{/each}
		</div>
	</section>
</div>
