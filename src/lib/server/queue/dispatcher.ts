import { resetPasswordEmailHandler } from './handlers/reset-password-email.handler';
import { sendEmailHandler } from './handlers/send-email.handler';
import { verificationEmailHandler } from './handlers/verification-email.handler';
import { TaskType, type TaskMessage } from './task.types';

/** A handler for one task type: the per-request bindings + that task's payload. */
type TaskHandler<TTask extends TaskMessage> = (
	env: CloudflareBindings,
	payload: TTask['payload']
) => Promise<void>;

/**
 * The registry — one handler function per task type. The mapped type keeps it
 * exhaustive: add a member to `TaskMessage` and TypeScript forces a matching
 * entry here.
 */
const handlers: { [TTask in TaskMessage as TTask['type']]: TaskHandler<TTask> } = {
	[TaskType.SendEmail]: sendEmailHandler,
	[TaskType.VerificationEmail]: verificationEmailHandler,
	[TaskType.ResetPasswordEmail]: resetPasswordEmailHandler
};

/**
 * Route a single task message to its registered handler. Called by the queue
 * consumer for each message, and by `enqueueTask` as an inline fallback when the
 * queue binding is unavailable.
 */
export async function dispatchTask(env: CloudflareBindings, message: TaskMessage): Promise<void> {
	const registry = handlers as unknown as Record<string, TaskHandler<TaskMessage> | undefined>;
	const handler = registry[message.type];
	if (!handler) {
		throw new Error(`[queue] no handler registered for task type: ${String(message.type)}`);
	}
	await handler(env, message.payload);
}
