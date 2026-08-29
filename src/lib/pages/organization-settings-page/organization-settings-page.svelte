<script lang="ts">
	import { onMount } from 'svelte';
	import { Loader2, Building2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import * as Avatar from '$lib/components/ui/avatar';
	import { ROUTES } from '$lib/constants';
	import type { OrgSettingsState } from './organization-settings.vm';
	import { OrgSettingsVM } from './organization-settings.vm';
	import OrgGeneralForm from './components/org-general-form.svelte';
	import OrgDangerZone from './components/org-danger-zone.svelte';

	let { currentUserId }: { currentUserId?: string } = $props();

	let view = $state<OrgSettingsState>({ current: null, members: [] });
	let isLoading = $state(true);

	const org = $derived(view.current?.organization ?? null);
	const roleName = $derived(view.current?.role?.name ?? null);
	const permissions = $derived(view.current?.permissions ?? []);
	const isOwner = $derived(view.current?.role?.isOwner ?? false);
	const canUpdate = $derived(permissions.includes('org:update'));
	const canDelete = $derived(isOwner || permissions.includes('org:delete'));

	const initials = $derived(
		(org?.name || 'Org')
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase() || 'OR'
	);

	onMount(() => {
		const subs = [
			OrgSettingsVM.state$.subscribe((s) => (view = s)),
			OrgSettingsVM.isLoading$.subscribe((v) => (isLoading = v)),
			OrgSettingsVM.error$.subscribe((e) => e && toast.error(e))
		];
		OrgSettingsVM.refresh();
		return () => subs.forEach((s) => s.unsubscribe());
	});
</script>

<div class="mx-auto max-w-3xl space-y-8 p-6">
	<header class="space-y-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight">Settings</h1>
			<p class="text-sm text-muted-foreground">
				Manage your organization's identity, profile and lifecycle.
			</p>
		</div>

		{#if org}
			<div class="flex items-center gap-3 border-b pb-4">
				<Avatar.Root class="size-11 rounded-lg after:rounded-lg">
					{#if org.logo}
						<Avatar.Image src={org.logo} alt={org.name} class="rounded-lg" />
					{/if}
					<Avatar.Fallback class="rounded-lg text-sm font-medium">{initials}</Avatar.Fallback>
				</Avatar.Root>
				<div class="min-w-0">
					<p class="truncate font-medium">{org.name}</p>
					<p class="truncate text-xs text-muted-foreground">{page.url.host}/{org.slug}</p>
				</div>
				{#if roleName}
					<Badge variant="secondary" class="ml-auto shrink-0">{roleName}</Badge>
				{/if}
			</div>
		{/if}
	</header>

	{#if isLoading}
		<div class="flex items-center gap-2 text-sm text-muted-foreground">
			<Loader2 class="size-4 animate-spin" /> Loading…
		</div>
	{:else if !org}
		<div class="rounded-lg border border-dashed p-8 text-center">
			<Building2 class="mx-auto size-8 text-muted-foreground" />
			<p class="mt-2 text-sm text-muted-foreground">No active organization selected.</p>
			<Button href={ROUTES.APP.ORGANIZATION} variant="outline" size="sm" class="mt-3">
				Go to dashboard
			</Button>
		</div>
	{:else}
		{#key org.id}
			<OrgGeneralForm {org} disabled={!canUpdate} onSaved={() => OrgSettingsVM.refresh()} />
		{/key}

		<OrgDangerZone
			orgName={org.name}
			{isOwner}
			{canDelete}
			{currentUserId}
			members={view.members}
			onChanged={() => OrgSettingsVM.refresh()}
		/>
	{/if}
</div>
