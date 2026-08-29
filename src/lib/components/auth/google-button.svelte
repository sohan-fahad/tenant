<script lang="ts">
	import { Loader2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button';
	import { signIn } from '$lib/client/auth';
	import { cn } from '$lib/utils';

	let {
		callbackURL,
		label = 'Continue with Google',
		class: className
	}: {
		callbackURL: string;
		label?: string;
		class?: string;
	} = $props();

	let loading = $state(false);

	async function onClick() {
		loading = true;
		const res = await signIn.social({ provider: 'google', callbackURL });
		// A successful social sign-in redirects the browser, so we only reach the
		// next line on error.
		if (res?.error) {
			loading = false;
			toast.error(res.error.message ?? 'Google sign-in failed');
		}
	}
</script>

<Button
	type="button"
	variant="outline"
	class={cn('w-full', className)}
	disabled={loading}
	onclick={onClick}
>
	{#if loading}
		<Loader2 class="mr-2 size-4 animate-spin" />
	{:else}
		<svg class="mr-2 size-4" viewBox="0 0 24 24" aria-hidden="true">
			<path
				fill="#4285F4"
				d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
			/>
			<path
				fill="#34A853"
				d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
			/>
			<path
				fill="#FBBC05"
				d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z"
			/>
			<path
				fill="#EA4335"
				d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.46 14.97.5 12 .5A11 11 0 0 0 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
			/>
		</svg>
	{/if}
	{label}
</Button>
