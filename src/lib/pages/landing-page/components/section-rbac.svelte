<script lang="ts">
	import { reveal } from '../reveal';
	import PermissionGrid from './permission-grid.svelte';

	// Parts render inline; a `code` part becomes a mono token. Kept structured so
	// the copy stays HTML-free (no {@html}).
	type Part = { t: 'text' | 'code'; v: string };
	const notes: { k: string; parts: Part[] }[] = [
		{
			k: 'Slugs, not names',
			parts: [
				{ t: 'text', v: 'Permissions are atomic ' },
				{ t: 'code', v: 'resource:action' },
				{ t: 'text', v: ' strings. Guards check the slug, never a role name.' }
			]
		},
		{
			k: 'System vs custom',
			parts: [
				{
					t: 'text',
					v: 'A seeded system catalog ships with the starter; each org can define its own custom permissions.'
				}
			]
		},
		{
			k: 'Per-organization roles',
			parts: [
				{
					t: 'text',
					v: 'Roles belong to an org. Assign or detach permissions in the dashboard — no redeploy.'
				}
			]
		}
	];
</script>

<section id="rbac" class="section" aria-labelledby="rbac-title">
	<div class="container">
		<div class="rbac__head">
			<p class="eyebrow" use:reveal>03 — RBAC · the point of the whole thing</p>
			<h2 id="rbac-title" class="section-title" use:reveal={{ delay: 60 }}>
				Permissions are the product.
			</h2>
			<p class="lede measure" use:reveal={{ delay: 100 }}>
				Authorization isn't a role name in an <span class="mono dim">if</span> — it's a set of
				permission slugs, resolved per organization and enforced on the API with
				<span class="mono dim">@RequirePermission()</span>.
			</p>
		</div>

		<div class="rbac__grid" use:reveal={{ delay: 80 }}>
			<PermissionGrid />
		</div>

		<div class="rbac__notes">
			{#each notes as note, i (note.k)}
				<div class="rbac__note" use:reveal={{ delay: 80 + i * 60 }}>
					<h3 class="mono rbac__note-k">{note.k}</h3>
					<p class="dim">
						{#each note.parts as part, pi (pi)}{#if part.t === 'code'}<code>{part.v}</code
								>{:else}{part.v}{/if}{/each}
					</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.rbac__head {
		max-width: 44rem;
	}
	.rbac__head .lede {
		margin-top: 1.1rem;
	}
	.rbac__grid {
		margin-top: 2.75rem;
	}
	.rbac__notes {
		margin-top: 2rem;
		display: grid;
		grid-template-columns: 1fr;
		gap: 1.5rem 2.5rem;
	}
	.rbac__note {
		padding-top: 1rem;
		border-top: 1px solid var(--line-2);
	}
	.rbac__note-k {
		font-size: 0.78rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--accent-text);
		margin-bottom: 0.5rem;
	}
	.rbac__note p {
		font-size: 0.92rem;
	}
	.rbac__note :global(code) {
		font-family: var(--font-mono);
		font-size: 0.85em;
		color: var(--fg);
		background: var(--ink-raise);
		border: 1px solid var(--line);
		border-radius: 4px;
		padding: 0.05rem 0.3rem;
	}

	@media (min-width: 760px) {
		.rbac__notes {
			grid-template-columns: repeat(3, 1fr);
		}
	}
</style>
