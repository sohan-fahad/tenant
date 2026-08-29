<script lang="ts">
	import { reveal } from '../reveal';

	const stack = [
		{ name: 'SvelteKit 2', note: 'app + routes' },
		{ name: 'Svelte 5', note: 'runes' },
		{ name: 'Tailwind 4', note: 'styling' },
		{ name: 'Hono', note: '/api router' },
		{ name: '@wilt/core', note: 'DI modules' },
		{ name: 'Drizzle ORM', note: 'schema + queries' },
		{ name: 'Cloudflare D1', note: 'SQLite' },
		{ name: 'Better Auth', note: 'sessions + org' },
		{ name: 'R2', note: 'file storage' },
		{ name: 'Vitest 4', note: 'tests' },
		{ name: 'pnpm', note: 'workspace' },
		{ name: 'Workers', note: 'runtime' }
	];
</script>

<section id="stack" class="section" aria-labelledby="stack-title">
	<div class="stack container">
		<div class="stack__copy">
			<p class="eyebrow" use:reveal>04 — Stack</p>
			<h2 id="stack-title" class="section-title" use:reveal={{ delay: 60 }}>
				One Worker. App and API in-process.
			</h2>
			<p class="lede measure" use:reveal={{ delay: 100 }}>
				The Hono API mounts inside the SvelteKit app under <span class="mono dim">/api</span> — no second
				deploy, no network hop between front end and back end. Nothing here is chosen to sound impressive;
				it's chosen to run on Workers.
			</p>
			<p class="stack__meta mono faint" use:reveal={{ delay: 140 }}>
				TypeScript 6 · strict · superforms + Zod · in-process Hono under /api
			</p>
		</div>

		<ul class="stack__list" use:reveal={{ delay: 80 }}>
			{#each stack as item (item.name)}
				<li class="stack__item">
					<span class="stack__name">{item.name}</span>
					<span class="stack__note mono faint">{item.note}</span>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.stack {
		display: grid;
		grid-template-columns: 1fr;
		gap: 2.5rem;
		align-items: start;
	}
	.stack__copy .lede {
		margin-top: 1.1rem;
	}
	.stack__meta {
		margin-top: 1.4rem;
		font-size: 0.8rem;
	}
	.stack__list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0;
		border-top: 1px solid var(--line);
		border-left: 1px solid var(--line);
	}
	.stack__item {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		padding: 0.95rem 1rem;
		border-bottom: 1px solid var(--line);
		border-right: 1px solid var(--line);
		transition: background 0.15s ease;
	}
	.stack__item:hover {
		background: var(--ink-raise);
	}
	.stack__name {
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--fg);
	}
	.stack__note {
		font-size: 0.72rem;
	}

	@media (min-width: 560px) {
		.stack__list {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	@media (min-width: 900px) {
		.stack {
			grid-template-columns: 5fr 6fr;
			gap: 4rem;
		}
		.stack__list {
			grid-template-columns: repeat(3, 1fr);
		}
	}
</style>
