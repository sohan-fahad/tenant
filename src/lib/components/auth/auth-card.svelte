<script lang="ts">
	import type { Snippet } from 'svelte';
	import { APP_NAME, ROUTES } from '$lib/constants';

	let {
		title,
		subtitle,
		lead,
		children,
		footer
	}: {
		title: string;
		subtitle?: string;
		/** Rich sub-line rendered under the title (e.g. the account-switch link). */
		lead?: Snippet;
		children: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<div class="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
	<div class="w-full max-w-sm">
		<div class="mb-8 flex flex-col items-center text-center">
			<a href={ROUTES.HOME} aria-label="{APP_NAME} home" class="mb-6">
				<span class="grid size-12 place-items-center rounded-xl bg-foreground p-2 shadow-sm">
					<img src="/logo.svg" alt="" class="size-full" />
				</span>
			</a>
			<h1 class="text-2xl font-semibold tracking-tight">{title}</h1>
			{#if lead}
				<p class="mt-1.5 text-sm text-muted-foreground">{@render lead()}</p>
			{:else if subtitle}
				<p class="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
			{/if}
		</div>

		<div class="space-y-4">
			{@render children()}
		</div>

		{#if footer}
			<div class="mt-8 text-center text-sm text-muted-foreground">
				{@render footer()}
			</div>
		{/if}
	</div>
</div>
