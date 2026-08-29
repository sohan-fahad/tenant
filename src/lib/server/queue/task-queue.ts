import { dispatchTask } from './dispatcher';
import type { TaskMessage } from './task.types';

export * from './task.types';

/**
 * Bindings shape once the `TASK_QUEUE` producer is declared in wrangler.jsonc.
 * Kept as a local cast so the code type-checks even before `pnpm cf-typegen`
 * regenerates `worker-configuration.d.ts` with the binding.
 */
type EnvWithTaskQueue = CloudflareBindings & { TASK_QUEUE?: Queue<TaskMessage> };

/**
 * Enqueue a task onto the single application task queue. The consumer
 * (`handleQueueBatch`) picks it up and routes it to the matching handler by
 * `type`.
 *
 * If the `TASK_QUEUE` binding is unavailable (a runtime without the producer
 * binding) the task runs inline, so mail is never silently dropped. Note that
 * under plain `vite dev` the binding IS present (via the platform proxy) but no
 * consumer runs — start `wrangler dev` (`pnpm wrangler:dev`) or deploy to
 * actually process queued tasks.
 */
export async function enqueueTask(env: CloudflareBindings, message: TaskMessage): Promise<void> {
	const queue = (env as EnvWithTaskQueue).TASK_QUEUE;
	if (queue) {
		await queue.send(message);
		return;
	}

	console.warn(`[queue] TASK_QUEUE binding missing — running "${message.type}" inline.`);
	await dispatchTask(env, message);
}
