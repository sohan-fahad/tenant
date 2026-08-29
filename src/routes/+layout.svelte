<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '../app.css';
	import { onMount } from 'svelte';
	import { dev } from '$app/environment';
	import { Toaster } from 'svelte-sonner';
	import { ModeWatcher } from 'mode-watcher';
	import NavigationProgress from '$lib/components/NavigationProgress.svelte';
	import { APP_NAME } from '$lib/constants';

	let { children } = $props();

	onMount(() => {
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker.register('/service-worker.js', { type: dev ? 'module' : 'classic' });
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/svg+xml" />
	<title>{APP_NAME}</title>
</svelte:head>

<!-- The app commits to the landing page's dark warm-ink theme. -->
<ModeWatcher defaultMode="dark" />
<NavigationProgress />
<Toaster richColors position="top-right" />
{@render children()}
