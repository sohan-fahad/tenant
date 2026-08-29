<script lang="ts">
	import { onMount } from 'svelte';
	import { UserPlus, Trash2, RefreshCw, Ban, Users, Mail, Loader2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import * as Tabs from '$lib/components/ui/tabs';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { InvitationsApiService, MembersApiService } from '$lib/services/apis';
	import type { InvitationStatus, MemberEntity } from '$lib/models/entities';
	import type { MembersState } from './members.vm';
	import { MembersVM } from './members.vm';
	import InviteMemberDialog from './components/invite-member-dialog.svelte';

	let { currentUserId }: { currentUserId?: string } = $props();

	let view = $state<MembersState>({ members: [], invitations: [], roles: [], permissions: [] });
	let isLoading = $state(true);
	let inviteOpen = $state(false);
	let pendingRemove = $state<MemberEntity | null>(null);

	const can = (slug: string) => view.permissions.includes(slug);
	const assignableRoles = $derived(view.roles.filter((r) => !r.isOwner));

	onMount(() => {
		const subs = [
			MembersVM.state$.subscribe((s) => (view = s)),
			MembersVM.isLoading$.subscribe((v) => (isLoading = v)),
			MembersVM.error$.subscribe((e) => e && toast.error(e))
		];
		MembersVM.refresh();
		return () => subs.forEach((s) => s.unsubscribe());
	});

	function fmtDate(value: string) {
		return new Date(value).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	function initials(name?: string | null, email?: string | null) {
		const base = (name || email || '?').trim();
		const parts = base.split(/\s+/).slice(0, 2);
		const letters = parts.map((w) => w[0]).join('');
		return (letters || base[0] || '?').toUpperCase();
	}

	const statusVariant: Record<
		InvitationStatus,
		'default' | 'secondary' | 'outline' | 'destructive'
	> = {
		pending: 'secondary',
		accepted: 'default',
		expired: 'outline',
		revoked: 'destructive',
		rejected: 'outline'
	};

	async function changeRole(memberId: string, roleId: string) {
		try {
			const res = await MembersApiService.updateRole(memberId, roleId);
			if (!res.success) throw new Error(res.message ?? 'Failed to update role');
			toast.success('Member role updated');
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			MembersVM.refresh();
		}
	}

	async function confirmRemove() {
		const member = pendingRemove;
		pendingRemove = null;
		if (!member) return;
		try {
			const res = await MembersApiService.remove(member.id);
			if (!res.success) throw new Error(res.message ?? 'Failed to remove member');
			toast.success('Member removed');
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			MembersVM.refresh();
		}
	}

	async function resend(id: string) {
		try {
			const res = await InvitationsApiService.resend(id);
			if (!res.success) throw new Error(res.message ?? 'Failed to resend');
			toast.success('Invitation resent');
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			MembersVM.refresh();
		}
	}

	async function revoke(id: string) {
		try {
			const res = await InvitationsApiService.revoke(id);
			if (!res.success) throw new Error(res.message ?? 'Failed to revoke');
			toast.success('Invitation revoked');
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			MembersVM.refresh();
		}
	}
</script>

<div class="mx-auto w-full max-w-4xl space-y-8 p-6 md:p-8">
	<!-- Header -->
	<header class="flex flex-wrap items-start justify-between gap-4">
		<div class="flex items-center gap-4">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-card text-muted-foreground"
			>
				<Users class="size-5" />
			</span>
			<div class="space-y-1">
				<h1 class="font-serif text-2xl leading-none tracking-tight">Members</h1>
				<p class="text-sm text-muted-foreground">Manage who belongs to this organization.</p>
			</div>
		</div>
		{#if can('members:invite')}
			<Button onclick={() => (inviteOpen = true)} disabled={assignableRoles.length === 0}>
				<UserPlus class="mr-1.5 size-4" /> Invite member
			</Button>
		{/if}
	</header>

	<Tabs.Root value="members" class="space-y-4">
		<Tabs.List>
			<Tabs.Trigger value="members">Members ({view.members.length})</Tabs.Trigger>
			{#if can('invitations:read')}
				<Tabs.Trigger value="invitations">Invitations ({view.invitations.length})</Tabs.Trigger>
			{/if}
		</Tabs.List>

		<!-- Members -->
		<Tabs.Content value="members">
			<div class="overflow-hidden rounded-xl border">
				<table class="w-full text-sm">
					<thead>
						<tr
							class="border-b bg-muted/30 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase"
						>
							<th class="px-4 py-3">Member</th>
							<th class="px-4 py-3">Role</th>
							<th class="px-4 py-3">Joined</th>
							<th class="px-4 py-3 text-right"><span class="sr-only">Actions</span></th>
						</tr>
					</thead>
					<tbody class="divide-y divide-border">
						{#if isLoading}
							<tr>
								<td colspan="4" class="px-4 py-12 text-center text-muted-foreground">
									<Loader2 class="mx-auto size-5 animate-spin" />
								</td>
							</tr>
						{:else if view.members.length === 0}
							<tr>
								<td colspan="4" class="px-4 py-12 text-center">
									<Users class="mx-auto size-8 text-muted-foreground/60" />
									<p class="mt-2 text-sm text-muted-foreground">No members yet.</p>
								</td>
							</tr>
						{:else}
							{#each view.members as m (m.id)}
								<tr class="transition-colors hover:bg-accent/30">
									<td class="px-4 py-3">
										<div class="flex items-center gap-3">
											<Avatar.Root class="size-9 shrink-0">
												{#if m.user?.image}
													<Avatar.Image src={m.user.image} alt={m.user?.name ?? ''} />
												{/if}
												<Avatar.Fallback class="text-xs font-medium">
													{initials(m.user?.name, m.user?.email)}
												</Avatar.Fallback>
											</Avatar.Root>
											<div class="min-w-0">
												<div class="flex items-center gap-2 font-medium">
													<span class="truncate">{m.user?.name ?? '—'}</span>
													{#if m.userId === currentUserId}
														<span class="text-xs font-normal text-muted-foreground">(you)</span>
													{/if}
												</div>
												<div class="truncate text-xs text-muted-foreground">
													{m.user?.email ?? ''}
												</div>
											</div>
										</div>
									</td>
									<td class="px-4 py-3">
										{#if m.role.isOwner || !can('members:update_role')}
											<Badge variant={m.role.isOwner ? 'default' : 'secondary'} class="capitalize">
												{m.role.name ?? 'member'}
											</Badge>
										{:else}
											<select
												value={m.role.id ?? ''}
												onchange={(e) => changeRole(m.id, e.currentTarget.value)}
												class="h-8 rounded-md border border-input bg-transparent px-2 text-sm transition-colors outline-none hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
											>
												{#each assignableRoles as r (r.id)}
													<option value={r.id}>{r.name}</option>
												{/each}
											</select>
										{/if}
									</td>
									<td class="px-4 py-3 text-muted-foreground">{fmtDate(m.joinedAt)}</td>
									<td class="px-4 py-3 text-right">
										{#if can('members:remove') && !(m.role.isOwner && m.userId === currentUserId)}
											<Button
												size="icon-sm"
												variant="ghost"
												class="text-muted-foreground hover:text-destructive"
												aria-label="Remove member"
												onclick={() => (pendingRemove = m)}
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

		<!-- Invitations -->
		{#if can('invitations:read')}
			<Tabs.Content value="invitations">
				<div class="overflow-hidden rounded-xl border">
					<table class="w-full text-sm">
						<thead>
							<tr
								class="border-b bg-muted/30 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase"
							>
								<th class="px-4 py-3">Invitee</th>
								<th class="px-4 py-3">Role</th>
								<th class="px-4 py-3">Status</th>
								<th class="px-4 py-3">Expires</th>
								<th class="px-4 py-3 text-right"><span class="sr-only">Actions</span></th>
							</tr>
						</thead>
						<tbody class="divide-y divide-border">
							{#if view.invitations.length === 0}
								<tr>
									<td colspan="5" class="px-4 py-12 text-center">
										<Mail class="mx-auto size-8 text-muted-foreground/60" />
										<p class="mt-2 text-sm text-muted-foreground">No invitations.</p>
									</td>
								</tr>
							{:else}
								{#each view.invitations as inv (inv.id)}
									<tr class="transition-colors hover:bg-accent/30">
										<td class="px-4 py-3">
											<div class="flex items-center gap-3">
												<span
													class="flex size-9 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground"
												>
													<Mail class="size-4" />
												</span>
												<span class="truncate">{inv.email}</span>
											</div>
										</td>
										<td class="px-4 py-3">{inv.role.name ?? '—'}</td>
										<td class="px-4 py-3">
											<Badge variant={statusVariant[inv.status]} class="capitalize"
												>{inv.status}</Badge
											>
										</td>
										<td class="px-4 py-3 text-muted-foreground">{fmtDate(inv.expiresAt)}</td>
										<td class="px-4 py-3">
											<div class="flex justify-end gap-1">
												{#if can('invitations:revoke') && inv.status === 'pending'}
													<Button size="sm" variant="ghost" onclick={() => resend(inv.id)}>
														<RefreshCw class="mr-1 size-3.5" /> Resend
													</Button>
													<Button
														size="sm"
														variant="ghost"
														class="text-muted-foreground hover:text-destructive"
														onclick={() => revoke(inv.id)}
													>
														<Ban class="mr-1 size-3.5" /> Revoke
													</Button>
												{/if}
											</div>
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

<InviteMemberDialog
	bind:open={inviteOpen}
	roles={view.roles}
	onInvited={() => MembersVM.refresh()}
/>

<AlertDialog.Root open={pendingRemove !== null} onOpenChange={(o) => !o && (pendingRemove = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Remove member?</AlertDialog.Title>
			<AlertDialog.Description>
				{pendingRemove?.user?.name ?? pendingRemove?.user?.email} will lose access to this organization.
				Their account is not deleted.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmRemove}>Remove</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
