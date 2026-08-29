<script lang="ts">
	import { onMount } from 'svelte';
	import { Loader2, Plus, ShieldCheck, Trash2, Lock, Check, KeyRound } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import * as Tabs from '$lib/components/ui/tabs';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { PermissionsApiService, RolesApiService } from '$lib/services/apis';
	import type { PermissionEntity, RoleEntity } from '$lib/models/entities';
	import type { RolesState } from './roles.vm';
	import { RolesVM } from './roles.vm';
	import CreateRoleDialog from './components/create-role-dialog.svelte';
	import CreatePermissionDialog from './components/create-permission-dialog.svelte';

	let view = $state<RolesState>({ roles: [], permissions: [], myPermissions: [] });
	let isLoading = $state(true);
	let selectedRoleId = $state<string | null>(null);
	let detailLoading = $state(false);
	let checked = $state<Record<string, boolean>>({});
	let saving = $state(false);
	let createRoleOpen = $state(false);
	let createPermOpen = $state(false);
	let pendingDeleteRole = $state<RoleEntity | null>(null);
	let pendingDeletePerm = $state<PermissionEntity | null>(null);

	const can = (s: string) => view.myPermissions.includes(s);
	const selectedRole = $derived(view.roles.find((r) => r.id === selectedRoleId) ?? null);
	const isOwnerSelected = $derived(selectedRole?.isOwner ?? false);
	const readOnly = $derived(isOwnerSelected || !can('roles:assign_permissions'));
	const systemPerms = $derived(view.permissions.filter((p) => p.isSystem));
	const customPerms = $derived(view.permissions.filter((p) => !p.isSystem));
	const selectedCount = $derived(
		isOwnerSelected ? view.permissions.length : Object.values(checked).filter(Boolean).length
	);

	onMount(() => {
		const subs = [
			RolesVM.state$.subscribe((s) => {
				view = s;
				if (!selectedRoleId || !s.roles.some((r) => r.id === selectedRoleId)) {
					const first = s.roles[0];
					if (first) selectRole(first.id);
					else selectedRoleId = null;
				}
			}),
			RolesVM.isLoading$.subscribe((v) => (isLoading = v)),
			RolesVM.error$.subscribe((e) => e && toast.error(e))
		];
		RolesVM.refresh();
		return () => subs.forEach((s) => s.unsubscribe());
	});

	async function selectRole(id: string) {
		selectedRoleId = id;
		detailLoading = true;
		checked = {};
		try {
			const res = await RolesApiService.getOne(id);
			if (res.success) {
				const map: Record<string, boolean> = {};
				for (const pid of res.data.permissionIds) map[pid] = true;
				checked = map;
			}
		} catch {
			/* selection detail failure is surfaced as an empty checkbox set */
		} finally {
			detailLoading = false;
		}
	}

	async function save() {
		if (!selectedRoleId) return;
		saving = true;
		const ids = Object.keys(checked).filter((k) => checked[k]);
		try {
			const res = await RolesApiService.assignPermissions(selectedRoleId, ids);
			if (!res.success) throw new Error(res.message ?? 'Failed to save permissions');
			toast.success('Permissions updated');
			RolesVM.refresh();
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			saving = false;
		}
	}

	async function confirmDeleteRole() {
		const role = pendingDeleteRole;
		pendingDeleteRole = null;
		if (!role) return;
		try {
			const res = await RolesApiService.remove(role.id);
			if (!res.success) throw new Error(res.message ?? 'Failed to delete role');
			toast.success('Role deleted');
			if (selectedRoleId === role.id) selectedRoleId = null;
			RolesVM.refresh();
		} catch (err) {
			toast.error((err as Error).message);
		}
	}

	async function confirmDeletePerm() {
		const perm = pendingDeletePerm;
		pendingDeletePerm = null;
		if (!perm) return;
		try {
			const res = await PermissionsApiService.remove(perm.id);
			if (!res.success) throw new Error(res.message ?? 'Failed to delete permission');
			toast.success('Permission deleted');
			RolesVM.refresh();
		} catch (err) {
			toast.error((err as Error).message);
		}
	}
</script>

<div class="mx-auto w-full max-w-5xl space-y-8 p-6 md:p-8">
	<!-- Header -->
	<header class="flex items-center gap-4">
		<span
			class="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-card text-muted-foreground"
		>
			<ShieldCheck class="size-5" />
		</span>
		<div class="space-y-1">
			<h1 class="font-serif text-2xl leading-none tracking-tight">Roles &amp; permissions</h1>
			<p class="text-sm text-muted-foreground">
				Group permissions into roles and assign them to members.
			</p>
		</div>
	</header>

	<Tabs.Root value="roles" class="space-y-4">
		<Tabs.List>
			<Tabs.Trigger value="roles">Roles</Tabs.Trigger>
			{#if can('permissions:read')}
				<Tabs.Trigger value="permissions">Permissions</Tabs.Trigger>
			{/if}
		</Tabs.List>

		<!-- Roles + assignment -->
		<Tabs.Content value="roles">
			<div class="grid gap-4 md:grid-cols-[260px_1fr]">
				<!-- role list -->
				<div class="space-y-2">
					{#if can('roles:create')}
						<Button size="sm" class="w-full" onclick={() => (createRoleOpen = true)}>
							<Plus class="mr-1.5 size-4" /> New role
						</Button>
					{/if}
					<div class="space-y-1.5">
						{#each view.roles as role (role.id)}
							<button
								class="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors {selectedRoleId ===
								role.id
									? 'border-primary/40 bg-accent/40'
									: 'hover:bg-accent/30'}"
								onclick={() => selectRole(role.id)}
							>
								<span
									class="flex size-8 shrink-0 items-center justify-center rounded-md border bg-card {selectedRoleId ===
									role.id
										? 'text-foreground'
										: 'text-muted-foreground'}"
								>
									<ShieldCheck class="size-4" />
								</span>
								<span class="min-w-0 flex-1">
									<span class="flex items-center gap-1.5">
										<span class="truncate text-sm font-medium">{role.name}</span>
										{#if role.isSystem}
											<Lock class="size-3 shrink-0 text-muted-foreground" />
										{/if}
									</span>
									<span class="block truncate text-xs text-muted-foreground">
										{role.memberCount}
										{role.memberCount === 1 ? 'member' : 'members'} · {role.permissionCount} perms
									</span>
								</span>
							</button>
						{/each}
						{#if view.roles.length === 0 && !isLoading}
							<p
								class="rounded-lg border border-dashed px-3 py-8 text-center text-xs text-muted-foreground"
							>
								No roles yet.
							</p>
						{/if}
					</div>
				</div>

				<!-- assignment panel -->
				<div class="rounded-xl border">
					{#if !selectedRole}
						<div class="flex flex-col items-center justify-center px-6 py-16 text-center">
							<ShieldCheck class="size-8 text-muted-foreground/60" />
							<p class="mt-2 text-sm text-muted-foreground">
								Select a role to manage its permissions.
							</p>
						</div>
					{:else}
						<div class="flex items-start justify-between gap-3 border-b p-5">
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									<ShieldCheck class="size-4 shrink-0 text-muted-foreground" />
									<span class="truncate font-serif text-lg leading-none">{selectedRole.name}</span>
									{#if selectedRole.isSystem}<Badge variant="outline">System</Badge>{/if}
								</div>
								{#if selectedRole.description}
									<p class="mt-1.5 text-xs text-muted-foreground">{selectedRole.description}</p>
								{/if}
								<p class="mt-1.5 text-xs text-muted-foreground">
									{selectedCount} of {view.permissions.length} permissions
								</p>
							</div>
							{#if can('roles:delete') && !selectedRole.isSystem}
								<Button
									size="sm"
									variant="ghost"
									class="shrink-0 text-muted-foreground hover:text-destructive"
									onclick={() => (pendingDeleteRole = selectedRole)}
								>
									<Trash2 class="mr-1 size-3.5" /> Delete
								</Button>
							{/if}
						</div>

						<div class="p-5">
							{#if isOwnerSelected}
								<p
									class="mb-4 rounded-lg border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground"
								>
									The Owner role always has every permission and cannot be edited.
								</p>
							{/if}

							{#if detailLoading}
								<div
									class="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
								>
									<Loader2 class="size-4 animate-spin" /> Loading…
								</div>
							{:else}
								{#snippet permGroup(title: string, list: PermissionEntity[])}
									{#if list.length > 0}
										<p
											class="mt-6 mb-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase first:mt-0"
										>
											{title}
										</p>
										<div class="grid gap-2 sm:grid-cols-2">
											{#each list as p (p.id)}
												{@const on = isOwnerSelected ? true : !!checked[p.id]}
												<label
													class="flex items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors {on
														? 'border-primary/40 bg-accent/30'
														: 'hover:bg-accent/20'} {readOnly
														? 'cursor-default'
														: 'cursor-pointer'}"
												>
													<span
														class="mt-px flex size-4 shrink-0 items-center justify-center rounded border transition-colors {on
															? 'border-primary bg-primary text-primary-foreground'
															: 'border-input'}"
													>
														{#if on}<Check class="size-3" />{/if}
													</span>
													<input
														type="checkbox"
														class="sr-only"
														checked={on}
														disabled={readOnly}
														onchange={(e) => (checked[p.id] = e.currentTarget.checked)}
													/>
													<span class="min-w-0">
														<span class="block truncate font-medium">{p.name}</span>
														<span class="block truncate font-mono text-xs text-muted-foreground">
															{p.slug}
														</span>
													</span>
												</label>
											{/each}
										</div>
									{/if}
								{/snippet}

								{@render permGroup('System permissions', systemPerms)}
								{@render permGroup('Custom permissions', customPerms)}

								{#if !readOnly}
									<div class="mt-6 flex justify-end border-t pt-4">
										<Button onclick={save} disabled={saving}>
											{#if saving}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
											Save permissions
										</Button>
									</div>
								{/if}
							{/if}
						</div>
					{/if}
				</div>
			</div>
		</Tabs.Content>

		<!-- Permission catalog -->
		{#if can('permissions:read')}
			<Tabs.Content value="permissions">
				<div class="mb-4 flex items-center justify-between gap-4">
					<p class="text-sm text-muted-foreground">
						System permissions are read-only. Custom permissions are org-scoped.
					</p>
					{#if can('permissions:create')}
						<Button size="sm" onclick={() => (createPermOpen = true)}>
							<Plus class="mr-1.5 size-4" /> New permission
						</Button>
					{/if}
				</div>
				<div class="overflow-hidden rounded-xl border">
					<table class="w-full text-sm">
						<thead>
							<tr
								class="border-b bg-muted/30 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase"
							>
								<th class="px-4 py-3">Permission</th>
								<th class="px-4 py-3">Slug</th>
								<th class="px-4 py-3">Type</th>
								<th class="px-4 py-3 text-right"><span class="sr-only">Actions</span></th>
							</tr>
						</thead>
						<tbody class="divide-y divide-border">
							{#if view.permissions.length === 0 && !isLoading}
								<tr>
									<td colspan="4" class="px-4 py-12 text-center">
										<KeyRound class="mx-auto size-8 text-muted-foreground/60" />
										<p class="mt-2 text-sm text-muted-foreground">No permissions.</p>
									</td>
								</tr>
							{:else}
								{#each view.permissions as p (p.id)}
									<tr class="transition-colors hover:bg-accent/30">
										<td class="px-4 py-3">
											<div class="flex items-center gap-3">
												<span
													class="flex size-8 shrink-0 items-center justify-center rounded-md border bg-card text-muted-foreground"
												>
													<KeyRound class="size-4" />
												</span>
												<span class="font-medium">{p.name}</span>
											</div>
										</td>
										<td class="px-4 py-3 font-mono text-xs text-muted-foreground">{p.slug}</td>
										<td class="px-4 py-3">
											{#if p.isSystem}
												<Badge variant="outline">System</Badge>
											{:else}
												<Badge variant="secondary">Custom</Badge>
											{/if}
										</td>
										<td class="px-4 py-3 text-right">
											{#if !p.isSystem && can('permissions:delete')}
												<Button
													size="icon-sm"
													variant="ghost"
													class="text-muted-foreground hover:text-destructive"
													aria-label="Delete permission"
													onclick={() => (pendingDeletePerm = p)}
												>
													<Trash2 class="size-4" />
												</Button>
											{/if}
										</td>
									</tr>
								{/each}
							{/if}
						</tbody>
					</table>
				</div>
			</Tabs.Content>
		{/if}
	</Tabs.Root>
</div>

<CreateRoleDialog
	bind:open={createRoleOpen}
	onCreated={(id) => {
		RolesVM.refresh();
		selectRole(id);
	}}
/>
<CreatePermissionDialog bind:open={createPermOpen} onCreated={() => RolesVM.refresh()} />

<AlertDialog.Root
	open={pendingDeleteRole !== null}
	onOpenChange={(o) => !o && (pendingDeleteRole = null)}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Delete role?</AlertDialog.Title>
			<AlertDialog.Description>
				"{pendingDeleteRole?.name}" will be permanently deleted. Roles with members can't be
				deleted.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmDeleteRole}>Delete</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root
	open={pendingDeletePerm !== null}
	onOpenChange={(o) => !o && (pendingDeletePerm = null)}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Delete permission?</AlertDialog.Title>
			<AlertDialog.Description>
				"{pendingDeletePerm?.slug}" will be removed from every role it's assigned to.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmDeletePerm}>Delete</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
