<script lang="ts">
	import { APP_NAME, ROUTES } from '$lib/constants';

	let { githubUrl = '' }: { githubUrl?: string } = $props();

	const year = new Date().getFullYear();

	const links = [
		{ href: '#auth', label: 'Auth' },
		{ href: '#orgs', label: 'Organizations' },
		{ href: '#rbac', label: 'RBAC' },
		{ href: '#stack', label: 'Stack' }
	];
</script>

<footer class="footer">
	<div class="footer__inner container">
		<div class="footer__brand">
			<a href={ROUTES.HOME} class="footer__mark" aria-label="{APP_NAME} home">
				<span class="logo-tile"><img src="/logo.svg" alt="" /></span>
				<span class="footer__name">{APP_NAME}</span>
			</a>
			<p class="faint footer__tag">Identity, organizations &amp; RBAC on Cloudflare Workers.</p>
		</div>

		<nav class="footer__nav" aria-label="Sections">
			{#each links as l (l.href)}
				<a href={l.href}>{l.label}</a>
			{/each}
			{#if githubUrl}
				<a href={githubUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
			{/if}
		</nav>
	</div>

	<div class="footer__base faint mono container">
		<span>© {year} {APP_NAME}</span>
		<span>Runs on one Cloudflare Worker · app + /api</span>
	</div>
</footer>

<style>
	.footer {
		border-top: 1px solid var(--line);
		padding-block: 3rem 2rem;
	}
	.footer__inner {
		display: grid;
		grid-template-columns: 1fr;
		gap: 1.75rem;
		align-items: start;
	}
	.footer__mark {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		text-decoration: none;
		color: var(--fg);
	}
	.footer__name {
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 1.2rem;
	}
	.footer__tag {
		margin-top: 0.8rem;
		font-size: 0.85rem;
		max-width: 22rem;
	}
	.footer__nav {
		display: flex;
		flex-wrap: wrap;
		gap: 1.25rem;
	}
	.footer__nav a {
		font-size: 0.88rem;
		color: var(--fg-dim);
		text-decoration: none;
		transition: color 0.15s ease;
	}
	.footer__nav a:hover {
		color: var(--fg);
	}
	.footer__base {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem;
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--line);
		font-size: 0.75rem;
	}

	@media (min-width: 720px) {
		.footer__inner {
			grid-template-columns: 1fr auto;
			gap: 3rem;
		}
	}
</style>
