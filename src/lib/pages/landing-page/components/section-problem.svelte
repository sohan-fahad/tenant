<script lang="ts">
	import { reveal } from '../reveal';

	// The snippet is rendered from tokens rather than raw markup so literal braces
	// (`{ }`) are plain text, not Svelte expression delimiters. Each line is a list
	// of tokens; `gap` adds breathing room before the "good" block.
	type Tok = { c?: string; v: string };
	const code: { gap?: boolean; tokens: Tok[] }[] = [
		{ tokens: [{ c: 'c-cross', v: '// what you keep writing' }] },
		{
			tokens: [{ v: 'if (user.role === ' }, { c: 'c-str', v: "'admin'" }, { v: ') allow();' }]
		},
		{ tokens: [{ c: 'c-cross', v: "// leaks across tenants, can't grow with the product" }] },
		{ gap: true, tokens: [{ c: 'c-check', v: '// what Tenet gives you' }] },
		{
			tokens: [{ v: '@RequirePermission(' }, { c: 'c-str', v: "'members:invite'" }, { v: ')' }]
		},
		{ tokens: [{ v: 'async invite() { ' }, { c: 'dim', v: '/* … */' }, { v: ' }' }] }
	];
</script>

<section class="section" aria-labelledby="problem-title">
	<div class="problem container">
		<div class="problem__lead">
			<p class="eyebrow" use:reveal>The layer nobody wants to write twice</p>
			<h2 id="problem-title" class="section-title" use:reveal={{ delay: 60 }}>
				Every new SaaS rewrites the same first month.
			</h2>
		</div>

		<div class="problem__cols">
			<div class="problem__prose measure" use:reveal={{ delay: 80 }}>
				<p>
					It always starts the same way. Sign-up, a verification email, password reset, then invites
					— a month of plumbing before a single feature ships. Authorization gets bolted on as it
					goes: a global <span class="dim">users.role</span> column and
					<span class="dim">if</span> checks that can't tell one tenant from the next.
				</p>
				<p class="faint">
					Tenet treats identity as the platform, not the first sprint. Roles live inside each
					organization; access is a set of permission slugs checked at the edge of every handler.
				</p>
			</div>

			<div class="problem__code" use:reveal={{ delay: 140 }}>
				<pre class="mono"><code
						>{#each code as line, i (i)}<span class="code-line" class:code-gap={line.gap}
								>{#each line.tokens as t, ti (ti)}<span class={t.c}>{t.v}</span>{/each}</span
							>{/each}</code
					></pre>
			</div>
		</div>
	</div>
</section>

<style>
	.problem__lead {
		max-width: 46rem;
	}
	.problem__cols {
		margin-top: 2.5rem;
		display: grid;
		grid-template-columns: 1fr;
		gap: 2rem;
		align-items: start;
	}
	.problem__prose p + p {
		margin-top: 1rem;
	}
	.problem__code {
		background: var(--ink-raise);
		border: 1px solid var(--line-2);
		border-radius: var(--r);
		padding: 1.1rem 1.25rem;
		overflow-x: auto;
	}
	.problem__code pre {
		margin: 0;
		font-size: 0.82rem;
		line-height: 1.85;
		color: var(--fg);
	}
	.code-line {
		display: block;
		white-space: pre;
	}
	.code-gap {
		margin-top: 0.9rem;
	}
	.c-cross {
		color: var(--revoked);
	}
	.c-check {
		color: var(--ok);
	}
	.c-str {
		color: var(--accent-text);
	}

	@media (min-width: 860px) {
		.problem__cols {
			grid-template-columns: 1fr 1fr;
			gap: 3rem;
		}
	}
</style>
