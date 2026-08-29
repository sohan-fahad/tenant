<script lang="ts">
	import { Loader2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Form from '$lib/components/ui/form';
	import { createPermissionSchema } from '$lib/schemas';
	import { PermissionsApiService } from '$lib/services/apis';

	let {
		open = $bindable(false),
		onCreated
	}: {
		open: boolean;
		onCreated?: () => void;
	} = $props();

	let submitting = $state(false);

	const form = superForm(defaults(zod4(createPermissionSchema)), {
		SPA: true,
		validators: zod4Client(createPermissionSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			if (!validated.valid) return;

			submitting = true;
			try {
				const res = await PermissionsApiService.create({
					slug: validated.data.slug.trim(),
					name: validated.data.name.trim(),
					description: validated.data.description?.trim() || undefined
				});
				if (!res.success) throw new Error(res.message ?? 'Failed to create permission');
				toast.success(`Permission "${res.data.slug}" created`);
				form.reset();
				open = false;
				onCreated?.();
			} catch (err) {
				toast.error((err as Error).message);
			} finally {
				submitting = false;
			}
		}
	});
	const { form: formData, enhance } = form;
</script>

<Dialog.Root bind:open onOpenChangeComplete={() => form.reset()}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Create a custom permission</Dialog.Title>
			<Dialog.Description>
				A <code class="rounded bg-muted px-1">resource:action</code> slug you can later assign to roles
				and guard new endpoints with.
			</Dialog.Description>
		</Dialog.Header>
		<form use:enhance class="space-y-4">
			<Form.Field {form} name="slug">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Slug</Form.Label>
						<Input {...props} bind:value={$formData.slug} placeholder="billing:export" />
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="name">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Name</Form.Label>
						<Input {...props} bind:value={$formData.name} placeholder="Export billing" />
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="description">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Description</Form.Label>
						<Input {...props} bind:value={$formData.description} placeholder="Optional" />
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button type="submit" disabled={submitting}>
					{#if submitting}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
					Create permission
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
