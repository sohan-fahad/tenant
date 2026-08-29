<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import AcceptInvitePage from '$lib/pages/accept-invite-page/accept-invite-page.svelte';

	let { data } = $props();
</script>

<AcceptInvitePage token={data.token} isLoggedIn={data.isLoggedIn} email={data.email} />
