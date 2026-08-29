<script lang="ts">
	// Thin shell — all logic lives in the page component. Reached only when the
	// caller has no organization yet (the server load bounces members into their
	// workspace).
	import CreateOrganizationPage from '$lib/pages/create-organization-page/create-organization-page.svelte';
	import { page } from '$app/state';
</script>

<CreateOrganizationPage user={page.data.user} />
