<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import { ROUTES } from '$lib/constants';
	import { reveal } from '../reveal';

	let { isAuthenticated = false }: { isAuthenticated?: boolean } = $props();
</script>

<section class="cta section" aria-labelledby="cta-title">
	<div class="cta__inner container">
		<div class="cta__text" use:reveal>
			<p class="mono cta__slug faint">git clone → your next SaaS</p>
			<h2 id="cta-title" class="display cta__title">
				Skip the first month.<br />Start on the part that's yours.
			</h2>
		</div>
		<div class="cta__actions" use:reveal={{ delay: 80 }}>
			{#if isAuthenticated}
				<a href={ROUTES.APP.ORGANIZATION} class="lnd-btn lnd-btn--primary">
					Go to dashboard <ArrowRight class="size-4" />
				</a>
			{:else}
				<a href={ROUTES.AUTH.SIGNUP} class="lnd-btn lnd-btn--primary">
					Get started <ArrowRight class="size-4" />
				</a>
				<a href={ROUTES.AUTH.LOGIN} class="lnd-btn lnd-btn--outline">Sign in</a>
			{/if}
		</div>
	</div>
</section>

<style>
	.cta__inner {
		display: grid;
		grid-template-columns: 1fr;
		gap: 2rem;
		align-items: end;
	}
	.cta__slug {
		font-size: 0.8rem;
		margin-bottom: 1rem;
	}
	.cta__title {
		font-size: clamp(2.1rem, 4.6vw, 3.4rem);
		color: var(--fg);
	}
	.cta__actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	@media (min-width: 820px) {
		.cta__inner {
			grid-template-columns: 1fr auto;
		}
	}
</style>
