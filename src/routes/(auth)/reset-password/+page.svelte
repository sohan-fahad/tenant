<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import ResetPasswordPage from '$lib/pages/reset-password-page/reset-password-page.svelte';

	let { data } = $props();
</script>

<ResetPasswordPage token={data.token} tokenError={data.tokenError} />
