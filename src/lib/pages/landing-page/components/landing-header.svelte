<script lang="ts">
	import { slide } from 'svelte/transition';
	import { browser } from '$app/environment';
	import { Menu, X } from '@lucide/svelte';
	import { APP_NAME, ROUTES } from '$lib/constants';

	let {
		isAuthenticated = false,
		githubUrl = ''
	}: { isAuthenticated?: boolean; githubUrl?: string } = $props();

	const sections = [
		{ href: '#auth', label: 'Auth' },
		{ href: '#orgs', label: 'Organizations' },
		{ href: '#rbac', label: 'RBAC' },
		{ href: '#stack', label: 'Stack' }
	];

	let scrolled = $state(false);
	let menuOpen = $state(false);

	const reduced =
		browser &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const drawerDuration = reduced ? 0 : 200;

	function onScroll() {
		scrolled = window.scrollY > 8;
	}

	function closeMenu() {
		menuOpen = false;
	}
</script>

{#snippet githubMark()}
	<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
		<path
			d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.96 0-1.32.47-2.39 1.24-3.23-.13-.3-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.23 0 4.63-2.81 5.65-5.49 5.95.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12.01 12.01 0 0 0 24 12.5C24 5.87 18.63.5 12 .5Z"
		/>
	</svg>
{/snippet}

<svelte:window onscroll={onScroll} />

<header class="lnd-header" class:is-scrolled={scrolled}>
	<div class="lnd-header__bar container">
		<a href={ROUTES.HOME} class="lnd-wordmark" aria-label="{APP_NAME} home">
			<span class="logo-tile"><img src="/logo.svg" alt="" /></span>
			<span class="lnd-wordmark__name">{APP_NAME}</span>
		</a>

		<nav class="lnd-nav" aria-label="Sections">
			{#each sections as s (s.href)}
				<a href={s.href} class="lnd-nav__link">{s.label}</a>
			{/each}
		</nav>

		<div class="lnd-header__cta">
			{#if githubUrl}
				<a
					href={githubUrl}
					class="lnd-icon-link"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="View source on GitHub"
				>
					{@render githubMark()}
				</a>
			{/if}
			{#if isAuthenticated}
				<a href={ROUTES.APP.ORGANIZATION} class="lnd-btn lnd-btn--primary lnd-btn--sm">Dashboard</a>
			{:else}
				<a href={ROUTES.AUTH.LOGIN} class="lnd-btn lnd-btn--ghost lnd-btn--sm">Sign in</a>
				<a href={ROUTES.AUTH.SIGNUP} class="lnd-btn lnd-btn--primary lnd-btn--sm">Get started</a>
			{/if}
		</div>

		<button
			type="button"
			class="lnd-burger"
			aria-label={menuOpen ? 'Close menu' : 'Open menu'}
			aria-expanded={menuOpen}
			aria-controls="lnd-mobile-menu"
			onclick={() => (menuOpen = !menuOpen)}
		>
			{#if menuOpen}<X class="size-5" />{:else}<Menu class="size-5" />{/if}
		</button>
	</div>

	{#if menuOpen}
		<div id="lnd-mobile-menu" class="lnd-drawer" transition:slide={{ duration: drawerDuration }}>
			<nav class="lnd-drawer__nav container" aria-label="Sections">
				{#each sections as s (s.href)}
					<a href={s.href} class="lnd-drawer__link" onclick={closeMenu}>{s.label}</a>
				{/each}
				{#if githubUrl}
					<a
						href={githubUrl}
						class="lnd-drawer__link lnd-drawer__link--github"
						target="_blank"
						rel="noopener noreferrer"
						onclick={closeMenu}
					>
						{@render githubMark()}
						<span>GitHub</span>
					</a>
				{/if}
				<div class="lnd-drawer__cta">
					{#if isAuthenticated}
						<a href={ROUTES.APP.ORGANIZATION} class="lnd-btn lnd-btn--primary" onclick={closeMenu}>
							Dashboard
						</a>
					{:else}
						<a href={ROUTES.AUTH.LOGIN} class="lnd-btn lnd-btn--outline" onclick={closeMenu}>
							Sign in
						</a>
						<a href={ROUTES.AUTH.SIGNUP} class="lnd-btn lnd-btn--primary" onclick={closeMenu}>
							Get started
						</a>
					{/if}
				</div>
			</nav>
		</div>
	{/if}
</header>

<style>
	.lnd-header {
		position: sticky;
		top: 0;
		z-index: 50;
		transition:
			background 0.2s ease,
			border-color 0.2s ease,
			backdrop-filter 0.2s ease;
		border-bottom: 1px solid transparent;
	}
	.lnd-header.is-scrolled {
		background: color-mix(in oklab, var(--ink) 72%, transparent);
		backdrop-filter: blur(12px) saturate(1.2);
		-webkit-backdrop-filter: blur(12px) saturate(1.2);
		border-bottom-color: var(--line);
	}
	.lnd-header__bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		height: 4rem;
	}
	.lnd-wordmark {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		text-decoration: none;
		color: var(--fg);
	}
	.lnd-wordmark__name {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 1.35rem;
		letter-spacing: -0.01em;
	}
	.lnd-nav {
		display: none;
		align-items: center;
		gap: 1.75rem;
	}
	.lnd-nav__link {
		font-size: 0.9rem;
		color: var(--fg-dim);
		text-decoration: none;
		transition: color 0.15s ease;
	}
	.lnd-nav__link:hover {
		color: var(--fg);
	}
	.lnd-header__cta {
		display: none;
		align-items: center;
		gap: 0.5rem;
	}
	.lnd-icon-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: var(--r-sm);
		color: var(--fg-dim);
		transition: color 0.15s ease;
	}
	.lnd-icon-link:hover {
		color: var(--fg);
	}
	.lnd-drawer__link--github {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.lnd-burger {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: var(--r-sm);
		color: var(--fg);
		border: 1px solid var(--line-2);
		background: transparent;
		cursor: pointer;
	}
	.lnd-drawer {
		border-top: 1px solid var(--line);
		background: color-mix(in oklab, var(--ink) 92%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}
	.lnd-drawer__nav {
		display: flex;
		flex-direction: column;
		padding-block: 1rem 1.5rem;
	}
	.lnd-drawer__link {
		padding: 0.85rem 0;
		font-size: 1.05rem;
		color: var(--fg);
		text-decoration: none;
		border-bottom: 1px solid var(--line);
	}
	.lnd-drawer__cta {
		display: grid;
		gap: 0.6rem;
		margin-top: 1.25rem;
	}

	@media (min-width: 900px) {
		.lnd-nav,
		.lnd-header__cta {
			display: flex;
		}
		.lnd-burger {
			display: none;
		}
	}
</style>
