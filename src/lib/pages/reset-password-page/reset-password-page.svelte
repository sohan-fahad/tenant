<script lang="ts">
	import { Loader2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Form from '$lib/components/ui/form';
	import AuthCard from '$lib/components/auth/auth-card.svelte';
	import { authClient } from '$lib/client/auth';
	import { resetPasswordSchema } from '$lib/schemas';
	import { ROUTES } from '$lib/constants';

	let {
		token = '',
		tokenError = false
	}: {
		token?: string;
		tokenError?: boolean;
	} = $props();

	let loading = $state(false);
	let error = $state('');

	const form = superForm(defaults(zod4(resetPasswordSchema)), {
		SPA: true,
		validators: zod4Client(resetPasswordSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			if (!validated.valid) return;

			loading = true;
			error = '';
			const res = await authClient.resetPassword({ newPassword: validated.data.password, token });
			loading = false;
			if (res.error) {
				error = res.error.message ?? 'Could not reset your password.';
				return;
			}
			toast.success('Password updated. You can sign in now.');
			await goto(ROUTES.AUTH.LOGIN);
		}
	});
	const { form: formData, enhance } = form;
</script>

<AuthCard title="Set a new password" subtitle="Choose a strong password you don't use elsewhere.">
	{#snippet footer()}
		<a class="font-medium text-foreground hover:underline" href={ROUTES.AUTH.LOGIN}
			>Back to sign in</a
		>
	{/snippet}

	{#if tokenError || !token}
		<div class="space-y-3">
			<p class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
				This reset link is invalid or has expired.
			</p>
			<Button href={ROUTES.AUTH.FORGOT_PASSWORD} variant="outline" class="w-full">
				Request a new link
			</Button>
		</div>
	{:else}
		<form use:enhance class="space-y-4">
			{#if error}
				<p class="field-error rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{error}
				</p>
			{/if}
			<Form.Field {form} name="password">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>New password</Form.Label>
						<Input
							{...props}
							type="password"
							bind:value={$formData.password}
							autocomplete="new-password"
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="confirm">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Confirm password</Form.Label>
						<Input
							{...props}
							type="password"
							bind:value={$formData.confirm}
							autocomplete="new-password"
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Button type="submit" class="w-full" disabled={loading}>
				{#if loading}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
				Update password
			</Button>
		</form>
	{/if}
</AuthCard>
