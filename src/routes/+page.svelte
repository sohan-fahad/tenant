<script lang="ts">
	// Thin shell — the public landing page component holds the content.
	import LandingPage from '$lib/pages/landing-page/landing-page.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<LandingPage
	isAuthenticated={data.isAuthenticated}
	origin={data.origin}
	githubUrl={data.githubUrl}
/>
