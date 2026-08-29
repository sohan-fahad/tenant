import { dispatchTask } from './dispatcher';
import type { TaskMessage } from './task.types';

/**
 * The Cloudflare Queue consumer for the single application task queue.
 *
 * It is wired into the deployed Worker's `queue` handler by
 * `scripts/wrap-cloudflare-worker.mjs` (the SvelteKit adapter only emits a
 * `fetch` handler, so the build wraps its worker to add this one). Each message
 * is routed to its handler by `type`; a failing task is retried (up to
 * `max_retries` in wrangler.jsonc), successful ones are acked.
 */
export async function handleQueueBatch(
	batch: MessageBatch<TaskMessage>,
	env: CloudflareBindings
): Promise<void> {
	for (const message of batch.messages) {
		try {
			await dispatchTask(env, message.body);
			message.ack();
		} catch (err) {
			console.error(`[queue] task "${message.body?.type}" failed — will retry:`, err);
			message.retry();
		}
	}
}
