<script lang="ts">
	import { Check, Lock } from '@lucide/svelte';

	// A live-feeling slice of the real Roles UI. Columns are actual system slugs
	// from rbac.constants.ts; rows are the seeded roles. Owner + Admin are locked
	// (Owner is protected, Admin gets the full catalog in v1). The Member row is
	// yours to play with — click an empty cell to "grant" it, exactly like
	// assigning a permission in the dashboard.
	const columns = [
		'dashboard:read',
		'members:read',
		'members:invite',
		'roles:assign_permissions',
		'org:update',
		'org:delete'
	];

	// Member's seeded baseline (dashboard:read, members:read); the rest start off.
	let memberGrants = $state<boolean[]>([true, true, false, false, false, false]);

	function toggleMember(i: number) {
		memberGrants[i] = !memberGrants[i];
	}

	const grantedCount = $derived(memberGrants.filter(Boolean).length);
</script>

<div class="grid">
	<div class="grid__scroll">
		<table class="grid__table" aria-label="Roles and their permission slugs">
			<thead>
				<tr>
					<th scope="col" class="grid__corner mono faint">role \ permission</th>
					{#each columns as slug (slug)}
						{@const [res, act] = slug.split(':')}
						<th scope="col" class="grid__col">
							<span class="mono grid__slug"><span class="res">{res}</span>:{act}</span>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row" class="grid__role">
						Owner <Lock class="faint size-3" />
						<span class="grid__role-tag">protected · all</span>
					</th>
					{#each columns as slug (slug)}
						<td class="grid__cell">
							<span class="cell cell--on cell--locked" aria-label="{slug}: granted, locked">
								<Check class="size-3.5" />
							</span>
						</td>
					{/each}
				</tr>
				<tr>
					<th scope="row" class="grid__role">
						Admin
						<span class="grid__role-tag">full catalog</span>
					</th>
					{#each columns as slug (slug)}
						<td class="grid__cell">
							<span class="cell cell--on cell--locked" aria-label="{slug}: granted, locked">
								<Check class="size-3.5" />
							</span>
						</td>
					{/each}
				</tr>
				<tr class="grid__row--live">
					<th scope="row" class="grid__role">
						Member
						<span class="grid__role-tag accent">{grantedCount} granted</span>
					</th>
					{#each columns as slug, i (slug)}
						<td class="grid__cell">
							<button
								type="button"
								class="cell cell--btn"
								class:cell--on={memberGrants[i]}
								aria-pressed={memberGrants[i]}
								aria-label="{slug}: {memberGrants[i] ? 'granted' : 'not granted'}, click to toggle"
								onclick={() => toggleMember(i)}
							>
								{#if memberGrants[i]}<Check class="size-3.5" />{/if}
							</button>
						</td>
					{/each}
				</tr>
			</tbody>
		</table>
	</div>
	<p class="grid__hint faint">
		Owner &amp; Admin are seeded and locked. Toggle a <span class="accent">Member</span> cell to grant
		a slug — the same edit as the dashboard's role editor.
	</p>
</div>

<style>
	.grid {
		border: 1px solid var(--line-2);
		border-radius: var(--r);
		background: var(--ink-raise);
		overflow: hidden;
	}
	.grid__scroll {
		overflow-x: auto;
	}
	.grid__table {
		width: 100%;
		border-collapse: collapse;
		min-width: 640px;
	}
	.grid__corner {
		text-align: left;
		font-size: 0.72rem;
		padding: 0.9rem 1rem;
		font-weight: 400;
		white-space: nowrap;
	}
	.grid__col {
		padding: 0.9rem 0.5rem;
		text-align: center;
		vertical-align: bottom;
		border-left: 1px solid var(--line);
	}
	.grid__slug {
		font-size: 0.72rem;
		color: var(--fg-dim);
	}
	.grid__role {
		text-align: left;
		padding: 0.85rem 1rem;
		font-weight: 500;
		font-size: 0.95rem;
		color: var(--fg);
		white-space: nowrap;
		border-top: 1px solid var(--line);
	}
	.grid__role-tag {
		display: block;
		font-family: var(--font-mono);
		font-size: 0.62rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--fg-faint);
		margin-top: 0.15rem;
	}
	.grid__cell {
		padding: 0.6rem;
		text-align: center;
		border-left: 1px solid var(--line);
		border-top: 1px solid var(--line);
	}
	.grid__row--live .grid__cell {
		background: color-mix(in oklab, var(--accent) 4%, transparent);
	}
	.cell {
		display: inline-grid;
		place-items: center;
		width: 1.55rem;
		height: 1.55rem;
		border-radius: 6px;
		border: 1px solid var(--line-2);
		color: #fff;
	}
	.cell--on {
		background: var(--accent);
		border-color: var(--accent);
	}
	.cell--locked {
		opacity: 0.85;
	}
	.cell--btn {
		cursor: pointer;
		background: var(--ink-sink);
		transition:
			background 0.14s ease,
			border-color 0.14s ease,
			transform 0.14s ease;
	}
	.cell--btn:hover {
		border-color: color-mix(in oklab, var(--accent) 60%, transparent);
	}
	.cell--btn.cell--on {
		background: var(--accent);
		border-color: var(--accent);
	}
	.cell--btn:active {
		transform: scale(0.92);
	}
	.grid__hint {
		font-size: 0.8rem;
		padding: 0.85rem 1rem;
		border-top: 1px solid var(--line);
		background: var(--ink-sink);
	}
</style>
