<script lang="ts">
	import { navigating } from '$app/state';
	import { Progress } from '$lib/components/ui/progress';
	import { fade } from 'svelte/transition';

	// Top-of-page loading bar shown while SvelteKit is navigating between pages.
	// Real progress isn't known, so we trickle toward 90% and snap to 100% on finish.
	let value = $state(0);
	let visible = $state(false);
	let trickle: ReturnType<typeof setInterval> | null = null;
	let hideTimer: ReturnType<typeof setTimeout> | null = null;

	function start() {
		if (hideTimer) {
			clearTimeout(hideTimer);
			hideTimer = null;
		}
		visible = true;
		value = 12;
		trickle ??= setInterval(() => {
			value = Math.min(90, value + Math.max(1, (90 - value) * 0.12));
		}, 200);
	}

	function done() {
		if (trickle) {
			clearInterval(trickle);
			trickle = null;
		}
		if (!visible) return;
		value = 100;
		hideTimer = setTimeout(() => {
			visible = false;
			value = 0;
		}, 250);
	}

	$effect(() => {
		if (navigating.to) start();
		else done();
	});
</script>

{#if visible}
	<div class="fixed inset-x-0 top-0 z-[100]" transition:fade={{ duration: 150 }}>
		<Progress
			{value}
			class="h-0.5 rounded-none bg-transparent [&>[data-slot=progress-indicator]]:transition-[transform] [&>[data-slot=progress-indicator]]:duration-200"
		/>
	</div>
{/if}
