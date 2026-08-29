<script lang="ts">
	import { reveal } from '../reveal';

	const invites = [
		{ email: 'dana@acme.dev', role: 'Admin', status: 'accepted', badge: 'accepted' },
		{ email: 'priya@acme.dev', role: 'Member', status: 'pending', badge: 'pending' },
		{ email: 'contractor@x.io', role: 'Member', status: 'revoked', badge: 'revoked' },
		{ email: 'old-lead@acme.dev', role: 'Admin', status: 'expired', badge: 'expired' }
	];
</script>

<section id="orgs" class="section" aria-labelledby="orgs-title">
	<div class="orgs container">
		<div class="orgs__copy">
			<p class="eyebrow" use:reveal>02 — Organizations</p>
			<h2 id="orgs-title" class="section-title" use:reveal={{ delay: 60 }}>
				Multi-tenant from the first commit.
			</h2>
			<p class="lede measure" use:reveal={{ delay: 100 }}>
				Create an organization and you're its Owner. Invite people by email with a role — anything
				but Owner. Members can belong to several orgs and switch between them; the dashboard and API
				follow the active tenant.
			</p>

			<ul class="orgs__facts measure" use:reveal={{ delay: 140 }}>
				<li>
					Invitations move through <span class="mono dim">pending → accepted</span>, or land on
					<span class="mono dim">expired</span> / <span class="mono dim">revoked</span>.
				</li>
				<li>
					Invitees accept at <span class="mono dim">/accept-invite?token=…</span>, signing in or up
					on the way through.
				</li>
				<li>Remove members freely — except the <strong>last Owner</strong>, which is protected.</li>
			</ul>
		</div>

		<div class="orgs__panel" use:reveal={{ delay: 120 }}>
			<div class="orgs__panel-head">
				<span class="mono faint">members / invitations</span>
				<span class="orgs__count mono">4</span>
			</div>
			<ul class="orgs__rows">
				{#each invites as inv (inv.email)}
					<li class="orgs__row">
						<span class="orgs__avatar" aria-hidden="true">{inv.email[0].toUpperCase()}</span>
						<span class="orgs__email mono">{inv.email}</span>
						<span class="orgs__role">{inv.role}</span>
						<span class="badge badge--{inv.badge}">
							<span class="dot"></span>{inv.status}
						</span>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.orgs {
		display: grid;
		grid-template-columns: 1fr;
		gap: 2.5rem;
		align-items: center;
	}
	.orgs__copy .lede {
		margin-top: 1.1rem;
	}
	.orgs__facts {
		margin-top: 1.6rem;
		display: grid;
		gap: 0.9rem;
		list-style: none;
		padding: 0;
	}
	.orgs__facts li {
		position: relative;
		padding-left: 1.1rem;
		font-size: 0.94rem;
		color: var(--fg-dim);
	}
	.orgs__facts li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.6rem;
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 2px;
		background: var(--accent);
	}
	.orgs__facts strong {
		color: var(--fg);
		font-weight: 600;
	}

	.orgs__panel {
		border: 1px solid var(--line-2);
		border-radius: var(--r);
		background: var(--ink-raise);
		overflow: hidden;
	}
	.orgs__panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.85rem 1rem;
		border-bottom: 1px solid var(--line);
		background: var(--ink-sink);
		font-size: 0.78rem;
	}
	.orgs__count {
		color: var(--fg-dim);
	}
	.orgs__rows {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.orgs__row {
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		align-items: center;
		gap: 0.75rem;
		padding: 0.85rem 1rem;
		border-top: 1px solid var(--line);
	}
	.orgs__row:first-child {
		border-top: none;
	}
	.orgs__avatar {
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 999px;
		background: var(--accent-soft);
		border: 1px solid color-mix(in oklab, var(--accent) 40%, transparent);
		color: var(--accent-text);
		font-size: 0.75rem;
		font-weight: 600;
		flex: none;
	}
	.orgs__email {
		font-size: 0.82rem;
		color: var(--fg);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.orgs__role {
		font-size: 0.8rem;
		color: var(--fg-faint);
	}

	@media (max-width: 560px) {
		.orgs__role {
			display: none;
		}
	}
	@media (min-width: 900px) {
		.orgs {
			grid-template-columns: 6fr 5fr;
			gap: 4rem;
		}
	}
</style>
