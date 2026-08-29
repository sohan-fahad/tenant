<script lang="ts">
	import { ArrowRight } from '@lucide/svelte';
	import { ROUTES } from '$lib/constants';
	import HeroMock from './hero-mock.svelte';

	let { isAuthenticated = false }: { isAuthenticated?: boolean } = $props();
</script>

<section class="hero">
	<div class="hero__lattice lattice" aria-hidden="true"></div>

	<div class="hero__grid container">
		<div class="hero__copy">
			<p class="eyebrow rise" style="--rise-delay: 0ms">Cloudflare Workers · SvelteKit · D1</p>

			<h1 class="display hero__title rise" style="--rise-delay: 60ms">
				Clone it once.<br />
				Never rebuild <span class="hero__mark">auth, orgs, or&nbsp;RBAC</span> again.
			</h1>

			<p class="lede hero__lede measure rise" style="--rise-delay: 130ms">
				Tenet is a multi-tenant starter for Cloudflare Workers — email &amp; password with
				verification, Google OAuth, organizations with email invites, and permission-slug RBAC.
				Wired through <strong>Better Auth</strong>, <strong>D1</strong>, and
				<strong>Cloudflare Email Sending</strong>. One Worker runs the app and an in-process Hono
				API.
			</p>

			<div class="hero__cta rise" style="--rise-delay: 200ms">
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

			<p class="mono hero__note faint rise" style="--rise-delay: 260ms">
				No global <span class="hero__code">users.role</span>. Every endpoint gated by a
				<span class="hero__code">resource:action</span> slug.
			</p>
		</div>

		<div class="hero__art rise" style="--rise-delay: 180ms">
			<HeroMock />
		</div>
	</div>
</section>

<style>
	.hero {
		position: relative;
		overflow: hidden;
		padding-block: clamp(3.5rem, 8vw, 7rem) clamp(3.5rem, 7vw, 6rem);
	}
	.hero__lattice {
		position: absolute;
		inset: -1px;
		z-index: 0;
		pointer-events: none;
		opacity: 0.7;
	}
	.hero__grid {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: 1fr;
		gap: clamp(2.5rem, 5vw, 4rem);
		align-items: center;
	}
	.hero__title {
		margin-top: 1.1rem;
		font-size: clamp(2.6rem, 6.4vw, 4.4rem);
	}
	.hero__mark {
		color: var(--accent-text);
	}
	.hero__lede {
		margin-top: 1.5rem;
	}
	.hero__lede strong {
		color: var(--fg);
		font-weight: 500;
	}
	.hero__cta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 2rem;
	}
	.hero__note {
		margin-top: 1.4rem;
		font-size: 0.8rem;
		line-height: 1.7;
	}
	.hero__code {
		color: var(--fg-dim);
		background: var(--ink-raise);
		border: 1px solid var(--line);
		border-radius: 4px;
		padding: 0.05rem 0.35rem;
	}
	.hero__art {
		width: 100%;
	}

	@media (max-width: 899px) {
		.hero__cta .lnd-btn {
			flex: 1 1 auto;
		}
	}
	@media (min-width: 900px) {
		.hero__grid {
			grid-template-columns: 7fr 5fr;
			gap: 4rem;
		}
	}
</style>
