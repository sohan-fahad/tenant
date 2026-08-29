<script lang="ts">
	// Thin shell — all logic lives in the page component.
	import OrganizationSettingsPage from '$lib/pages/organization-settings-page/organization-settings-page.svelte';

	let { data } = $props();
</script>

<OrganizationSettingsPage currentUserId={data.user?.id} />
