<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import SignupPage from '$lib/pages/signup-page/signup-page.svelte';

	let { data } = $props();
</script>

<SignupPage googleEnabled={data.googleEnabled} redirectTo={data.redirectTo} />
