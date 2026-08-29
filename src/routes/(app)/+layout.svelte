<script lang="ts">
	// The `(app)` group only enforces auth (see `+layout.server.ts`). The chrome
	// lives one level down in `[slug]/+layout.svelte`, so the `/organization`
	// onboarding flow renders full-bleed without a workspace sidebar.
	let { children } = $props();
</script>

{@render children()}
