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
	import { signUp } from '$lib/client/auth';
	import { signupSchema } from '$lib/schemas/auth.schema';
	import { ROUTES } from '$lib/constants';

	let {
		googleEnabled = false,
		redirectTo = ROUTES.APP.ORGANIZATION
	}: { googleEnabled?: boolean; redirectTo?: string } = $props();

	let error = $state('');
	let loading = $state(false);

	const form = superForm(defaults(zod4(signupSchema)), {
		SPA: true,
		validators: zod4Client(signupSchema),
		async onUpdate({ form: validated, cancel }) {
			cancel();
			if (!validated.valid) return;

			loading = true;
			error = '';
			const { name, email, password } = validated.data;
			// requireEmailVerification is on: sign-up creates the account and fires a
			// verification email, but does NOT create a usable session. Route the user
			// to "check your inbox" rather than the (still-gated) dashboard.
			const res = await signUp.email({ name, email, password, callbackURL: redirectTo });
			loading = false;
			if (res.error) {
				error = res.error.message ?? 'Sign up failed';
				return;
			}
			await goto(`${ROUTES.AUTH.VERIFY_EMAIL}?email=${encodeURIComponent(email)}`);
		}
	});
	const { form: formData, enhance } = form;
</script>

<AuthCard title="Create your account">
	{#snippet lead()}
		Already have an account? <a
			class="font-medium text-foreground hover:underline"
			href={ROUTES.AUTH.LOGIN}>Sign in</a
		>
	{/snippet}

	{#if googleEnabled}
		<GoogleButton callbackURL={redirectTo} label="Sign up with Google" class="" />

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

		<Form.Field {form} name="name">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>Full name</Form.Label>
					<Input
						{...props}
						type="text"
						placeholder="Ada Lovelace"
						bind:value={$formData.name}
						autocomplete="name"
					/>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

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
					<Form.Label>Password</Form.Label>
					<PasswordInput
						{...props}
						placeholder="At least 8 characters"
						bind:value={$formData.password}
						autocomplete="new-password"
					/>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<Button type="submit" class="w-full" disabled={loading}>
			{#if loading}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
			Create account
		</Button>
	</form>
</AuthCard>
