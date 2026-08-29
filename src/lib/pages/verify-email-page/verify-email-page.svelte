<script lang="ts">
	import { untrack } from 'svelte';
	import { Loader2, MailCheck } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import AuthCard from '$lib/components/auth/auth-card.svelte';
	import { authClient } from '$lib/client/auth';
	import { ROUTES } from '$lib/constants';

	let { email = '' }: { email?: string } = $props();

	// Seed the editable field from the query-param email once (untracked so this
	// isn't a reactive read of the prop inside $state initialisation).
	let address = $state(untrack(() => email));
	let sending = $state(false);

	async function resend() {
		if (!address) {
			toast.error('Enter the email address you signed up with.');
			return;
		}
		sending = true;
		const res = await authClient.sendVerificationEmail({
			email: address,
			callbackURL: ROUTES.APP.ORGANIZATION
		});
		sending = false;
		if (res.error) {
			toast.error(res.error.message ?? 'Could not send the verification email.');
			return;
		}
		toast.success('Verification email sent. Check your inbox.');
	}
</script>

<AuthCard title="Verify your email" subtitle="We sent you a verification link.">
	{#snippet footer()}
		Already verified? <a
			class="font-medium text-foreground hover:underline"
			href={ROUTES.AUTH.LOGIN}>Sign in</a
		>
	{/snippet}

	<div
		class="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-muted/30 p-5 text-center"
	>
		<MailCheck class="size-8 text-muted-foreground" />
		<p class="text-sm text-muted-foreground">
			Click the link in the email{address ? ` sent to ${address}` : ''} to activate your account. The
			link opens your dashboard once confirmed.
		</p>
	</div>

	<div class="space-y-2">
		<label for="verify-email" class="text-sm font-medium">Didn't get it?</label>
		<Input id="verify-email" type="email" bind:value={address} placeholder="you@example.com" />
		<Button type="button" class="w-full" variant="outline" disabled={sending} onclick={resend}>
			{#if sending}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
			Resend verification email
		</Button>
	</div>
</AuthCard>
