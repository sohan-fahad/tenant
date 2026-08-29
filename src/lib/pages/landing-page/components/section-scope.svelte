<script lang="ts">
	import { Check, Minus } from '@lucide/svelte';
	import { reveal } from '../reveal';

	const inScope = [
		'Clone-and-go identity: email, Google, verified sessions',
		'Organizations, email invites, membership & switcher',
		'Dashboard IAM — roles, permissions, assignment',
		'A permission-gated resource pattern to copy'
	];

	const notInScope = [
		'Stripe, subscriptions, usage metering',
		'SAML / SSO, magic links, passkeys',
		'SCIM provisioning',
		'A real vertical domain (CRM, LMS, …)'
	];
</script>

<section class="section" aria-labelledby="scope-title">
	<div class="container">
		<div class="scope__head">
			<p class="eyebrow" use:reveal>Honest scope</p>
			<h2 id="scope-title" class="section-title" use:reveal={{ delay: 60 }}>
				What you get — and what you don't.
			</h2>
		</div>

		<div class="scope__cols">
			<div class="scope__col" use:reveal={{ delay: 80 }}>
				<h3 class="scope__col-title">In the box</h3>
				<ul>
					{#each inScope as item (item)}
						<li>
							<span class="scope__icn scope__icn--in"><Check class="size-3.5" /></span>
							{item}
						</li>
					{/each}
				</ul>
			</div>

			<div class="scope__col" use:reveal={{ delay: 140 }}>
				<h3 class="scope__col-title faint">Not in v1</h3>
				<ul>
					{#each notInScope as item (item)}
						<li class="scope__out">
							<span class="scope__icn scope__icn--out"><Minus class="size-3.5" /></span>
							{item}
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</div>
</section>

<style>
	.scope__head {
		max-width: 42rem;
	}
	.scope__cols {
		margin-top: 2.5rem;
		display: grid;
		grid-template-columns: 1fr;
		gap: 2rem;
	}
	.scope__col-title {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--accent-text);
		margin-bottom: 1.1rem;
		padding-bottom: 0.75rem;
		border-bottom: 1px solid var(--line-2);
	}
	.scope__col ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.9rem;
	}
	.scope__col li {
		display: flex;
		align-items: flex-start;
		gap: 0.7rem;
		font-size: 0.95rem;
		color: var(--fg-dim);
	}
	.scope__out {
		color: var(--fg-faint);
	}
	.scope__icn {
		display: grid;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		border-radius: 5px;
		flex: none;
		margin-top: 0.05rem;
	}
	.scope__icn--in {
		background: var(--accent-soft);
		border: 1px solid color-mix(in oklab, var(--accent) 45%, transparent);
		color: var(--accent-text);
	}
	.scope__icn--out {
		background: transparent;
		border: 1px solid var(--line-2);
		color: var(--fg-faint);
	}

	@media (min-width: 760px) {
		.scope__cols {
			grid-template-columns: 1fr 1fr;
			gap: 3.5rem;
		}
	}
</style>
