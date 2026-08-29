<script lang="ts">
	import { Loader2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Form from '$lib/components/ui/form';
	import { inviteMemberSchema } from '$lib/schemas';
	import { InvitationsApiService } from '$lib/services/apis';
	import type { RoleEntity } from '$lib/models/entities';

	let {
		open = $bindable(false),
		roles = [],
		onInvited
	}: {
		open: boolean;
		roles: RoleEntity[];
		onInvited?: () => void;
	} = $props();

	// The Owner role cannot be invited into (ownership transfer is out of scope).
	const assignableRoles = $derived(roles.filter((r) => !r.isOwner));

	let submitting = $state(false);

	const form = superForm(defaults(zod4(inviteMemberSchema)), {
		SPA: true,
		validators: zod4Client(inviteMemberSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			if (!validated.valid) return;

			submitting = true;
			try {
				const res = await InvitationsApiService.create({
					email: validated.data.email.trim(),
					roleId: validated.data.roleId
				});
				if (!res.success) throw new Error(res.message ?? 'Failed to send invitation');
				toast.success('Invitation sent');
				form.reset();
				open = false;
				onInvited?.();
			} catch (err) {
				toast.error((err as Error).message);
			} finally {
				submitting = false;
			}
		}
	});
	const { form: formData, enhance } = form;

	// Preselect the first assignable role when the dialog opens (no `$effect`).
	function onOpenChange(next: boolean) {
		if (next && !$formData.roleId && assignableRoles.length > 0) {
			$formData.roleId = assignableRoles[0].id;
		}
	}
</script>

<Dialog.Root bind:open {onOpenChange} onOpenChangeComplete={() => form.reset()}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Invite a member</Dialog.Title>
			<Dialog.Description>They'll receive an email with a link to join.</Dialog.Description>
		</Dialog.Header>
		<form use:enhance class="space-y-4">
			<Form.Field {form} name="email">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Email</Form.Label>
						<Input
							{...props}
							type="email"
							bind:value={$formData.email}
							placeholder="teammate@example.com"
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="roleId">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Role</Form.Label>
						<select
							{...props}
							bind:value={$formData.roleId}
							class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
						>
							{#each assignableRoles as r (r.id)}
								<option value={r.id}>{r.name}</option>
							{/each}
						</select>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit" disabled={submitting}>
					{#if submitting}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
					Send invitation
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
