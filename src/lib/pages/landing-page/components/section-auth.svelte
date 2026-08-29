<script lang="ts">
	import { Mail, KeyRound, RotateCcw } from '@lucide/svelte';
	import { reveal } from '../reveal';
</script>

<section id="auth" class="section" aria-labelledby="auth-title">
	<div class="container">
		<div class="auth__head">
			<p class="eyebrow" use:reveal>01 — Authentication</p>
			<h2 id="auth-title" class="section-title" use:reveal={{ delay: 60 }}>
				Sign-in is already done.
			</h2>
			<p class="lede measure" use:reveal={{ delay: 100 }}>
				Two ways in, both production-shaped. Email accounts require a verified address before they
				reach the dashboard, and every transactional message is sent by Cloudflare — no Resend, no
				SMTP relay.
			</p>
		</div>

		<div class="auth__paths">
			<div class="auth__path" use:reveal={{ delay: 60 }}>
				<div class="auth__path-head">
					<span class="auth__icon"><Mail class="size-4" /></span>
					<h3>Email &amp; password</h3>
				</div>
				<ul class="auth__list">
					<li><KeyRound class="accent size-4" /> Password sign-up with required verification</li>
					<li><RotateCcw class="accent size-4" /> Password reset over email</li>
					<li>
						<Mail class="accent size-4" /> Verify + reset mail via
						<span class="mono dim">env.EMAIL.send()</span>
					</li>
				</ul>
				<p class="mono auth__route faint">GET /verify-email?token=…</p>
			</div>

			<div class="auth__path" use:reveal={{ delay: 130 }}>
				<div class="auth__path-head">
					<span class="auth__icon auth__icon--g" aria-hidden="true">G</span>
					<h3>Google OAuth</h3>
				</div>
				<ul class="auth__list">
					<li><span class="auth__tick" aria-hidden="true"></span> One-click Google sign-in</li>
					<li>
						<span class="auth__tick" aria-hidden="true"></span> Enabled the moment creds are set
					</li>
					<li>
						<span class="auth__tick" aria-hidden="true"></span> Sessions verified out of the box
					</li>
				</ul>
				<p class="mono auth__route faint">GET /api/auth/callback/google</p>
			</div>
		</div>
	</div>
</section>

<style>
	.auth__head {
		max-width: 42rem;
	}
	.auth__head .lede {
		margin-top: 1.1rem;
	}
	.auth__paths {
		margin-top: 3rem;
		display: grid;
		grid-template-columns: 1fr;
		gap: 1.5rem;
	}
	.auth__path {
		padding: 1.5rem 1.6rem 1.4rem;
		border: 1px solid var(--line);
		border-radius: var(--r);
		background: linear-gradient(180deg, var(--ink-raise), transparent);
	}
	.auth__path-head {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		margin-bottom: 1.15rem;
	}
	.auth__path-head h3 {
		font-family: var(--font-display);
		font-size: 1.4rem;
		font-weight: 500;
		letter-spacing: -0.01em;
	}
	.auth__icon {
		display: grid;
		place-items: center;
		width: 2.1rem;
		height: 2.1rem;
		border-radius: var(--r-sm);
		background: var(--accent-soft);
		border: 1px solid color-mix(in oklab, var(--accent) 45%, transparent);
		color: var(--accent-text);
	}
	.auth__icon--g {
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--fg);
		background: var(--ink-sink);
		border-color: var(--line-2);
	}
	.auth__list {
		display: grid;
		gap: 0.85rem;
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.auth__list li {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.94rem;
		color: var(--fg-dim);
	}
	.auth__tick {
		width: 0.9rem;
		height: 0.9rem;
		border-radius: 3px;
		border: 1px solid color-mix(in oklab, var(--accent) 55%, transparent);
		background: var(--accent-soft);
		flex: none;
	}
	.auth__route {
		margin-top: 1.3rem;
		padding-top: 1rem;
		border-top: 1px solid var(--line);
		font-size: 0.78rem;
	}

	@media (min-width: 800px) {
		.auth__paths {
			grid-template-columns: 1fr 1fr;
			gap: 2rem;
		}
	}
</style>
