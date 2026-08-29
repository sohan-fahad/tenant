<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import MembersPage from '$lib/pages/members-page/members-page.svelte';

	let { data } = $props();
</script>

<MembersPage currentUserId={data.user?.id} />
