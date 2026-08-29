<script lang="ts">
	import { Loader2, MailQuestion } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button';
	import AuthCard from '$lib/components/auth/auth-card.svelte';
	import { InvitationsApiService } from '$lib/services/apis';
	import { ROUTES } from '$lib/constants';

	let {
		token = '',
		isLoggedIn = false,
		email = ''
	}: {
		token?: string;
		isLoggedIn?: boolean;
		email?: string;
	} = $props();

	let accepting = $state(false);

	// Where auth should return the user so they land back here to accept.
	const returnTo = $derived(
		`${ROUTES.AUTH.LOGIN}?redirectTo=${encodeURIComponent(`${ROUTES.AUTH.ACCEPT_INVITE}?token=${token}`)}`
	);
	const signupReturnTo = $derived(
		`${ROUTES.AUTH.SIGNUP}?redirectTo=${encodeURIComponent(`${ROUTES.AUTH.ACCEPT_INVITE}?token=${token}`)}`
	);

	async function accept() {
		accepting = true;
		try {
			const res = await InvitationsApiService.accept(token);
			if (!res.success) throw new Error(res.message ?? 'Could not accept the invitation');
			toast.success('Invitation accepted');
			await goto(ROUTES.APP.ORGANIZATION, { invalidateAll: true });
		} catch (err) {
			toast.error((err as Error).message);
			accepting = false;
		}
	}
</script>

<AuthCard title="Organization invitation" subtitle="Join the organization you were invited to.">
	{#if !token}
		<div class="space-y-3">
			<p class="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
				This invitation link is missing or invalid.
			</p>
			<Button href={ROUTES.AUTH.LOGIN} variant="outline" class="w-full">Go to sign in</Button>
		</div>
	{:else if isLoggedIn}
		<div
			class="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-muted/30 p-5 text-center"
		>
			<MailQuestion class="size-8 text-muted-foreground" />
			<p class="text-sm text-muted-foreground">
				You're signed in as <span class="font-medium text-foreground">{email}</span>. Accept to join
				— the invitation must match this email address.
			</p>
		</div>
		<Button class="w-full" onclick={accept} disabled={accepting}>
			{#if accepting}<Loader2 class="mr-2 size-4 animate-spin" />{/if}
			Accept invitation
		</Button>
	{:else}
		<p class="text-sm text-muted-foreground">
			Sign in or create an account with the invited email address to accept this invitation.
		</p>
		<div class="space-y-2">
			<Button href={returnTo} class="w-full">Sign in</Button>
			<Button href={signupReturnTo} variant="outline" class="w-full">Create an account</Button>
		</div>
	{/if}
</AuthCard>
