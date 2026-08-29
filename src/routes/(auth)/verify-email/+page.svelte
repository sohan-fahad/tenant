<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import VerifyEmailPage from '$lib/pages/verify-email-page/verify-email-page.svelte';

	let { data } = $props();
</script>

<VerifyEmailPage email={data.email} />
