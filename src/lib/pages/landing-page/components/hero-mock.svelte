<script lang="ts">
	import { Check, Lock } from '@lucide/svelte';

	// A faithful-feeling mock of the dashboard's role editor: pick a role on the
	// left, its assigned permission slugs light up on the right. Owner is locked
	// (protected), mirroring the real seed. Purely presentational state.
	type Role = { name: string; tag?: string; locked?: boolean; perms: string[] };

	const perms = [
		'dashboard:read',
		'members:read',
		'members:invite',
		'roles:create',
		'roles:assign_permissions',
		'org:update'
	];

	const roles: Role[] = [
		{ name: 'Owner', tag: 'protected', locked: true, perms },
		{ name: 'Admin', perms },
		{ name: 'Member', perms: ['dashboard:read', 'members:read'] },
		{ name: 'Support', tag: 'custom', perms: ['dashboard:read', 'members:read', 'members:invite'] }
	];

	let selected = $state(1); // Admin
	const active = $derived(roles[selected]);
</script>

<div class="mock" role="group" aria-label="Role editor: assigning permission slugs to a role">
	<div class="mock__chrome">
		<span class="mono mock__path">dashboard / roles</span>
		<span class="mock__dots" aria-hidden="true"><i></i><i></i><i></i></span>
	</div>

	<div class="mock__body">
		<div class="mock__roles" role="tablist" aria-label="Roles">
			{#each roles as role, i (role.name)}
				<button
					type="button"
					role="tab"
					aria-selected={selected === i}
					class="mock__role"
					class:is-active={selected === i}
					onclick={() => (selected = i)}
				>
					<span class="mock__role-name">
						{role.name}
						{#if role.locked}<Lock class="faint size-3" />{/if}
					</span>
					{#if role.tag}<span class="mock__role-tag">{role.tag}</span>{/if}
				</button>
			{/each}
		</div>

		<div class="mock__perms">
			<div class="mock__perms-head faint mono">
				permissions · {active.perms.length}/{perms.length}
			</div>
			{#each perms as slug (slug)}
				{@const on = active.perms.includes(slug)}
				{@const [res, act] = slug.split(':')}
				<div class="mock__perm" class:is-on={on}>
					<span class="mock__box" class:is-on={on} aria-hidden="true">
						{#if on}<Check class="size-3" />{/if}
					</span>
					<span class="mono mock__slug">
						<span class="res">{res}</span>:{act}
					</span>
				</div>
			{/each}
		</div>
	</div>

	<div class="mock__foot faint mono">
		@RequirePermission(<span class="accent">'members:invite'</span>)
	</div>
</div>

<style>
	.mock {
		background: var(--ink-raise);
		border: 1px solid var(--line-2);
		border-radius: var(--r);
		overflow: hidden;
		box-shadow: 0 24px 60px -30px rgba(0, 0, 0, 0.8);
	}
	.mock__chrome {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.7rem 0.9rem;
		border-bottom: 1px solid var(--line);
		background: var(--ink-sink);
	}
	.mock__path {
		font-size: 0.75rem;
		color: var(--fg-faint);
	}
	.mock__dots {
		display: inline-flex;
		gap: 0.35rem;
	}
	.mock__dots i {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 999px;
		background: var(--line-2);
	}
	.mock__body {
		display: grid;
		grid-template-columns: 8.5rem 1fr;
	}
	.mock__roles {
		display: flex;
		flex-direction: column;
		padding: 0.5rem;
		gap: 0.15rem;
		border-right: 1px solid var(--line);
	}
	.mock__role {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.15rem;
		padding: 0.5rem 0.6rem;
		border-radius: var(--r-sm);
		background: transparent;
		border: 1px solid transparent;
		color: var(--fg-dim);
		cursor: pointer;
		text-align: left;
		transition:
			background 0.15s ease,
			color 0.15s ease,
			border-color 0.15s ease;
	}
	.mock__role:hover {
		color: var(--fg);
		background: color-mix(in oklab, var(--fg) 5%, transparent);
	}
	.mock__role.is-active {
		color: var(--fg);
		background: var(--accent-soft);
		border-color: color-mix(in oklab, var(--accent) 50%, transparent);
	}
	.mock__role-name {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.9rem;
		font-weight: 500;
	}
	.mock__role-tag {
		font-family: var(--font-mono);
		font-size: 0.62rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--fg-faint);
	}
	.mock__perms {
		padding: 0.65rem 0.8rem 0.8rem;
	}
	.mock__perms-head {
		font-size: 0.72rem;
		padding: 0.25rem 0.15rem 0.55rem;
	}
	.mock__perm {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.4rem 0.15rem;
		border-top: 1px solid var(--line);
	}
	.mock__box {
		display: grid;
		place-items: center;
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 5px;
		border: 1px solid var(--line-2);
		color: #fff;
		flex: none;
	}
	.mock__box.is-on {
		background: var(--accent);
		border-color: var(--accent);
	}
	.mock__slug {
		font-size: 0.82rem;
		color: var(--fg-faint);
	}
	.mock__perm.is-on .mock__slug {
		color: var(--fg);
	}
	.mock__foot {
		font-size: 0.75rem;
		padding: 0.7rem 0.9rem;
		border-top: 1px solid var(--line);
		background: var(--ink-sink);
		overflow-x: auto;
		white-space: nowrap;
	}
</style>
