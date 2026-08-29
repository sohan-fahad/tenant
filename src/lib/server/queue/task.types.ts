/**
 * The single application task queue's message contract.
 *
 * One queue (`TASK_QUEUE`) carries every background job; the `type` field is the
 * discriminator the consumer uses to route each message to its own handler
 * function (see `dispatcher.ts`). Today the only jobs are transactional email,
 * but the shape is deliberately open so new task types slot in by adding a
 * member to `TaskMessage` + a handler to the registry.
 */

export const TaskType = {
	/** A fully-rendered email — subject + html + text prepared by the caller. */
	SendEmail: 'email.send',
	/** An email-verification link — the handler renders the branded template. */
	VerificationEmail: 'email.verification',
	/** A password-reset link — the handler renders the branded template. */
	ResetPasswordEmail: 'email.reset_password'
} as const;

export type TaskType = (typeof TaskType)[keyof typeof TaskType];

/** Payload for a pre-rendered email (`email.send`). */
export interface SendEmailPayload {
	to: string | string[];
	subject: string;
	html: string;
	text: string;
}

/** Payload for a link email (verification / reset) — the handler does the rendering. */
export interface LinkEmailPayload {
	email: string;
	url: string;
}

export interface SendEmailTask {
	type: typeof TaskType.SendEmail;
	payload: SendEmailPayload;
}

export interface VerificationEmailTask {
	type: typeof TaskType.VerificationEmail;
	payload: LinkEmailPayload;
}

export interface ResetPasswordEmailTask {
	type: typeof TaskType.ResetPasswordEmail;
	payload: LinkEmailPayload;
}

/** Every message that can travel on the task queue. */
export type TaskMessage = SendEmailTask | VerificationEmailTask | ResetPasswordEmailTask;
