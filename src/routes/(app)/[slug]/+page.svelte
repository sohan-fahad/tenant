<script lang="ts">
	// Thin shell — all logic lives in the page component. Identity comes from the
	// `[slug]` layout; the page loads the rest of the workspace detail itself.
	import DashboardPage from '$lib/pages/dashboard-page/dashboard-page.svelte';

	let { data } = $props();
</script>

<DashboardPage user={data.user} org={data.org} role={data.role} />
