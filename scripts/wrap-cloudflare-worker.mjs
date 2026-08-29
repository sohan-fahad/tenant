/**
 * Adds a Cloudflare Queue consumer to the SvelteKit worker.
 *
 * `@sveltejs/adapter-cloudflare` generates a worker that only exports a `fetch`
 * handler (to `.svelte-kit/cloudflare/_worker.js`, which is also the deploy
 * `main`). To serve queued tasks from the SAME Worker we run this step after
 * `vite build`: it moves the generated worker aside to `_sveltekit.js` and
 * writes a new `_worker.js` that re-exports its `fetch` plus a `queue` handler
 * backed by `src/lib/server/queue/consumer.ts`.
 *
 * The rename keeps the file in the same directory, so the generated worker's
 * own relative imports (server bundle + manifest) still resolve. wrangler
 * bundles the TypeScript consumer when it packages `_worker.js`.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, '.svelte-kit', 'cloudflare');
const workerPath = path.join(dir, '_worker.js');
const sveltekitPath = path.join(dir, '_sveltekit.js');

const MARKER = '@generated queue-wrapper';

if (!existsSync(workerPath)) {
	console.error(
		'[wrap-worker] .svelte-kit/cloudflare/_worker.js not found — run `vite build` first.'
	);
	process.exit(1);
}

// A fresh `vite build` always rewrites `_worker.js` as the pristine SvelteKit
// worker; this guard only trips if the script is run twice without a rebuild.
if (readFileSync(workerPath, 'utf8').includes(MARKER)) {
	console.log('[wrap-worker] _worker.js is already the queue wrapper — skipping.');
	process.exit(0);
}

renameSync(workerPath, sveltekitPath);

writeFileSync(
	workerPath,
	`// ${MARKER} — written by scripts/wrap-cloudflare-worker.mjs (do not edit).
// The SvelteKit adapter's fetch-only worker was moved to ./_sveltekit.js; this
// entry re-exports it and adds the Cloudflare Queue consumer so one Worker
// serves both HTTP requests and queued tasks.
import sveltekit from './_sveltekit.js';
import { handleQueueBatch } from '../../src/lib/server/queue/consumer';

export default {
	fetch: (request, env, ctx) => sveltekit.fetch(request, env, ctx),
	queue: (batch, env) => handleQueueBatch(batch, env)
};
`
);

console.log('[wrap-worker] wrapped _worker.js with the queue consumer.');
