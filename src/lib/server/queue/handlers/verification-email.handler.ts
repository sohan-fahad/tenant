import { renderActionEmail, sendEmail } from '../../email/send-email';
import type { LinkEmailPayload } from '../task.types';

/**
 * `email.verification` — render the branded "verify your email" template around
 * the verification link and send it. Rendering lives here (not at the call site)
 * so the producer only has to hand over `{ email, url }`.
 */
export async function verificationEmailHandler(
	env: CloudflareBindings,
	payload: LinkEmailPayload
): Promise<void> {
	const appName = env.EMAIL_FROM_NAME || 'Tenet';
	const { html, text } = renderActionEmail({
		appName,
		heading: 'Verify your email',
		body: `Thanks for signing up. Confirm ${payload.email} to activate your account and access your dashboard.`,
		buttonLabel: 'Verify email',
		url: payload.url
	});
	await sendEmail(env, { to: payload.email, subject: 'Verify your email', html, text });
}
