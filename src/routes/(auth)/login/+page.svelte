<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import LoginPage from '$lib/pages/login-page/login-page.svelte';

	let { data } = $props();
</script>

<LoginPage googleEnabled={data.googleEnabled} redirectTo={data.redirectTo} />
