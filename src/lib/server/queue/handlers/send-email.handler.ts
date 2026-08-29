import { sendEmail } from '../../email/send-email';
import type { SendEmailPayload } from '../task.types';

/**
 * `email.send` — deliver an already-rendered email. The caller is responsible
 * for the subject/html/text (e.g. the invitation service renders its own
 * template); this handler is the thin bridge to Cloudflare Email Sending.
 */
export async function sendEmailHandler(
	env: CloudflareBindings,
	payload: SendEmailPayload
): Promise<void> {
	await sendEmail(env, {
		to: payload.to,
		subject: payload.subject,
		html: payload.html,
		text: payload.text
	});
}
