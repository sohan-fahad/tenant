import { renderActionEmail, sendEmail } from '../../email/send-email';
import type { LinkEmailPayload } from '../task.types';

/**
 * `email.reset_password` — render the branded "reset your password" template
 * around the reset link and send it. Rendering lives here so the producer only
 * has to hand over `{ email, url }`.
 */
export async function resetPasswordEmailHandler(
	env: CloudflareBindings,
	payload: LinkEmailPayload
): Promise<void> {
	const appName = env.EMAIL_FROM_NAME || 'Tenet';
	const { html, text } = renderActionEmail({
		appName,
		heading: 'Reset your password',
		body: `We received a request to reset the password for ${payload.email}. Click the button below to choose a new password. This link expires in 1 hour.`,
		buttonLabel: 'Reset password',
		url: payload.url
	});
	await sendEmail(env, { to: payload.email, subject: 'Reset your password', html, text });
}
