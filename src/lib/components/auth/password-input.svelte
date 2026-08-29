<script lang="ts">
	import { Eye, EyeOff } from '@lucide/svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { Input } from '$lib/components/ui/input';
	import { cn } from '$lib/utils';

	let {
		value = $bindable(''),
		class: className,
		...restProps
	}: { value?: string } & Omit<HTMLInputAttributes, 'type' | 'value'> = $props();

	// Local-only reveal state — RxJS/effects stay out of .svelte files, and a
	// plain reactive boolean is all the eye toggle needs.
	let visible = $state(false);
</script>

<div class="relative">
	<Input
		{...restProps}
		type={visible ? 'text' : 'password'}
		bind:value
		class={cn('pr-10', className)}
	/>
	<button
		type="button"
		tabindex="-1"
		onclick={() => (visible = !visible)}
		class="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground"
		aria-label={visible ? 'Hide password' : 'Show password'}
	>
		{#if visible}
			<EyeOff class="size-4" aria-hidden="true" />
		{:else}
			<Eye class="size-4" aria-hidden="true" />
		{/if}
	</button>
</div>
