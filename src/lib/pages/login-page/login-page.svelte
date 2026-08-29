<script lang="ts">
	import { Loader2 } from '@lucide/svelte';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Form from '$lib/components/ui/form';
	import AuthCard from '$lib/components/auth/auth-card.svelte';
	import GoogleButton from '$lib/components/auth/google-button.svelte';
	import PasswordInput from '$lib/components/auth/password-input.svelte';
	import { signIn } from '$lib/client/auth';
	import { loginSchema } from '$lib/schemas/auth.schema';
	import { ROUTES } from '$lib/constants';

	let {
		googleEnabled = false,
		redirectTo = ROUTES.APP.ORGANIZATION
	}: { googleEnabled?: boolean; redirectTo?: string } = $props();

	let error = $state('');
	let loading = $state(false);

	const form = superForm(defaults(zod4(loginSchema)), {
		SPA: true,
		validators: zod4Client(loginSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			if (!validated.valid) return;

			loading = true;
			error = '';
			const { email, password } = validated.data;
			const res = await signIn.email({ email, password, callbackURL: redirectTo });
			if (res.error) {
				loading = false;
				// Unverified email/password accounts are blocked from signing in — send
				// them to resend / check their inbox instead of a dead error.
				if (res.error.status === 403 || res.error.code === 'EMAIL_NOT_VERIFIED') {
					await goto(`${ROUTES.AUTH.VERIFY_EMAIL}?email=${encodeURIComponent(email)}`);
					return;
				}
				error = res.error.message ?? 'Login failed';
				return;
			}
			await goto(redirectTo);
		}
	});
	const { form: formData, enhance } = form;
</script>

<AuthCard title="Welcome back!">
	{#snippet lead()}
		Don't have an account? <a
			class="font-medium text-foreground hover:underline"
			href={ROUTES.AUTH.SIGNUP}>Sign up</a
		>
	{/snippet}

	{#if googleEnabled}
		<GoogleButton callbackURL={redirectTo} class="" />

		<div class="relative py-1">
			<div class="absolute inset-0 flex items-center"><span class="w-full border-t"></span></div>
			<div class="relative flex justify-center text-xs">
				<span class="bg-background px-2 text-muted-foreground">or</span>
			</div>
		</div>
	{/if}

	<form use:enhance class="space-y-5">
		{#if error}
			<p class="field-error rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
				{error}
			</p>
		{/if}

		<Form.Field {form} name="email">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>Email</Form.Label>
					<Input
						{...props}
						type="email"
						placeholder="you@company.com"
						bind:value={$formData.email}
						autocomplete="email"
					/>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<Form.Field {form} name="password">
			<Form.Control>
				{#snippet children({ props })}
					<div class="flex items-center justify-between">
						<Form.Label>Password</Form.Label>
						<a
							class="text-xs text-muted-foreground hover:text-foreground hover:underline"
							href={ROUTES.AUTH.FORGOT_PASSWORD}
						>
							Forgot password?
						</a>
					</div>
					<PasswordInput
						{...props}
						placeholder="••••••••"
						bind:value={$formData.password}
						autocomplete="current-password"
					/>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<Button type="submit" class="w-full" disabled={loading}>
			{#if loading}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
			Sign in
		</Button>
	</form>
</AuthCard>
