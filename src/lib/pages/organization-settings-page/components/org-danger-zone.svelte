<script lang="ts">
	import { Crown, LogOut, Trash2, Loader2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { goto, invalidateAll } from '$app/navigation';
	import * as Card from '$lib/components/ui/card';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Separator } from '$lib/components/ui/separator';
	import { ROUTES } from '$lib/constants';
	import { OrganizationApiService } from '$lib/services/apis';
	import type { MemberEntity } from '$lib/models/entities';

	let {
		orgName,
		isOwner,
		canDelete,
		currentUserId,
		members,
		onChanged
	}: {
		orgName: string;
		isOwner: boolean;
		canDelete: boolean;
		currentUserId?: string;
		members: MemberEntity[];
		onChanged?: () => void;
	} = $props();

	// Ownership can only go to another member.
	const transferCandidates = $derived(members.filter((m) => m.userId !== currentUserId));

	let targetMemberId = $state('');
	let transferOpen = $state(false);
	let leaveOpen = $state(false);
	let deleteOpen = $state(false);
	let deleteConfirm = $state('');
	let busy = $state(false);

	$effect(() => {
		if (transferOpen && !targetMemberId && transferCandidates.length > 0) {
			targetMemberId = transferCandidates[0].id;
		}
	});

	async function transfer() {
		if (!targetMemberId || busy) return;
		busy = true;
		try {
			const res = await OrganizationApiService.transferOwnership(targetMemberId);
			if (!res.success) throw new Error(res.message ?? 'Failed to transfer ownership');
			toast.success('Ownership transferred');
			transferOpen = false;
			await invalidateAll();
			onChanged?.();
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			busy = false;
		}
	}

	async function leave() {
		if (busy) return;
		busy = true;
		try {
			const res = await OrganizationApiService.leave();
			if (!res.success) throw new Error(res.message ?? 'Failed to leave organization');
			toast.success('You left the organization');
			leaveOpen = false;
			await invalidateAll();
			await goto(ROUTES.APP.ORGANIZATION);
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			busy = false;
		}
	}

	async function remove() {
		if (deleteConfirm !== orgName || busy) return;
		busy = true;
		try {
			const res = await OrganizationApiService.remove();
			if (!res.success) throw new Error(res.message ?? 'Failed to delete organization');
			toast.success('Organization deleted');
			deleteOpen = false;
			await invalidateAll();
			await goto(ROUTES.APP.ORGANIZATION);
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			busy = false;
		}
	}
</script>

<Card.Root class="border-destructive/40">
	<Card.Header>
		<Card.Title class="text-destructive">Danger zone</Card.Title>
		<Card.Description>Irreversible and destructive actions.</Card.Description>
	</Card.Header>
	<Card.Content class="space-y-4">
		<!-- Transfer ownership (owner only) -->
		{#if isOwner}
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p class="text-sm font-medium">Transfer ownership</p>
					<p class="text-xs text-muted-foreground">
						Make another member the owner. You'll become an Admin.
					</p>
				</div>
				<Button
					variant="outline"
					size="sm"
					disabled={transferCandidates.length === 0}
					onclick={() => (transferOpen = true)}
				>
					<Crown class="mr-1.5 size-4" /> Transfer
				</Button>
			</div>
			<Separator />
		{/if}

		<!-- Leave org -->
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<p class="text-sm font-medium">Leave organization</p>
				<p class="text-xs text-muted-foreground">
					Remove yourself from {orgName}. {isOwner
						? 'Transfer ownership first if you are the last owner.'
						: ''}
				</p>
			</div>
			<Button variant="outline" size="sm" onclick={() => (leaveOpen = true)}>
				<LogOut class="mr-1.5 size-4" /> Leave
			</Button>
		</div>

		<!-- Delete org (owner only) -->
		{#if canDelete}
			<Separator />
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p class="text-sm font-medium">Delete organization</p>
					<p class="text-xs text-muted-foreground">
						Permanently delete {orgName} and all its members, roles and invitations.
					</p>
				</div>
				<Button variant="destructive" size="sm" onclick={() => (deleteOpen = true)}>
					<Trash2 class="mr-1.5 size-4" /> Delete
				</Button>
			</div>
		{/if}
	</Card.Content>
</Card.Root>

<!-- Transfer confirm -->
<AlertDialog.Root bind:open={transferOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Transfer ownership</AlertDialog.Title>
			<AlertDialog.Description>
				The selected member becomes the Owner with full control. You will be demoted to Admin.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<div class="space-y-1.5">
			<label for="transfer-target" class="text-sm font-medium">New owner</label>
			<select
				id="transfer-target"
				bind:value={targetMemberId}
				class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			>
				{#each transferCandidates as m (m.id)}
					<option value={m.id}>{m.user?.name ?? m.user?.email ?? m.userId}</option>
				{/each}
			</select>
		</div>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={busy}>Cancel</AlertDialog.Cancel>
			<Button variant="default" disabled={busy || !targetMemberId} onclick={transfer}>
				{#if busy}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
				Transfer ownership
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Leave confirm -->
<AlertDialog.Root bind:open={leaveOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Leave {orgName}?</AlertDialog.Title>
			<AlertDialog.Description>
				You'll lose access to this organization until you're invited back.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={busy}>Cancel</AlertDialog.Cancel>
			<Button variant="destructive" disabled={busy} onclick={leave}>
				{#if busy}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
				Leave organization
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Delete confirm -->
<AlertDialog.Root bind:open={deleteOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Delete {orgName}?</AlertDialog.Title>
			<AlertDialog.Description>
				This permanently deletes the organization and everything in it. This cannot be undone.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<div class="space-y-1.5">
			<label for="delete-confirm" class="text-sm font-medium">
				Type <span class="font-semibold">{orgName}</span> to confirm
			</label>
			<Input
				id="delete-confirm"
				bind:value={deleteConfirm}
				placeholder={orgName}
				autocomplete="off"
			/>
		</div>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={busy}>Cancel</AlertDialog.Cancel>
			<Button variant="destructive" disabled={busy || deleteConfirm !== orgName} onclick={remove}>
				{#if busy}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
				Delete organization
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
