<script lang="ts">
	import { Loader2 } from '@lucide/svelte';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Form from '$lib/components/ui/form';
	import AuthCard from '$lib/components/auth/auth-card.svelte';
	import { authClient } from '$lib/client/auth';
	import { forgotPasswordSchema } from '$lib/schemas';
	import { ROUTES } from '$lib/constants';

	let loading = $state(false);
	let sent = $state(false);
	let sentTo = $state('');
	let error = $state('');

	const form = superForm(defaults(zod4(forgotPasswordSchema)), {
		SPA: true,
		validators: zod4Client(forgotPasswordSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			if (!validated.valid) return;

			loading = true;
			error = '';
			const { email } = validated.data;
			// `redirectTo` is where Better Auth sends the user AFTER it validates the
			// token from the email — it lands on /reset-password?token=... .
			const res = await authClient.requestPasswordReset({
				email,
				redirectTo: `${window.location.origin}${ROUTES.AUTH.RESET_PASSWORD}`
			});
			loading = false;
			if (res.error) {
				error = res.error.message ?? 'Could not send the reset email.';
				return;
			}
			sentTo = email;
			sent = true;
		}
	});
	const { form: formData, enhance } = form;
</script>

<AuthCard title="Reset your password" subtitle="We'll email you a link to set a new one.">
	{#snippet footer()}
		Remembered it? <a class="font-medium text-foreground hover:underline" href={ROUTES.AUTH.LOGIN}
			>Sign in</a
		>
	{/snippet}

	{#if sent}
		<p class="rounded-md bg-muted/50 px-3 py-3 text-sm text-muted-foreground">
			If an account exists for <span class="font-medium text-foreground">{sentTo}</span>, a reset
			link is on its way. Check your inbox.
		</p>
	{:else}
		<form use:enhance class="space-y-4">
			{#if error}
				<p class="field-error rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{error}
				</p>
			{/if}
			<Form.Field {form} name="email">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Email</Form.Label>
						<Input {...props} type="email" bind:value={$formData.email} autocomplete="email" />
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Button type="submit" class="w-full" disabled={loading}>
				{#if loading}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
				Send reset link
			</Button>
		</form>
	{/if}
</AuthCard>
