/**
 * The ONLY outbound-mail path in the app.
 *
 * Every transactional email — email verification, password reset, organization
 * invitation — goes through `sendEmail()` -> Cloudflare Email Sending
 * (`env.EMAIL.send()`). There is deliberately no Resend / Nodemailer / SMTP
 * fallback: the `from` domain must be an onboarded Email Sending domain
 * (`npx wrangler email sending enable <domain>`), and the binding is declared in
 * wrangler.jsonc as `send_email: [{ "name": "EMAIL" }]`.
 *
 * If the `EMAIL` binding is missing (e.g. `vite dev` without the platform proxy)
 * we throw loudly rather than silently dropping the mail — a swallowed
 * verification email looks like a broken signup to the user.
 */

export interface SendEmailOptions {
	to: string | string[];
	subject: string;
	html: string;
	text: string;
}

export async function sendEmail(env: CloudflareBindings, opts: SendEmailOptions): Promise<void> {
	if (!env?.EMAIL) {
		throw new Error(
			'EMAIL binding is not available. Add `send_email: [{ "name": "EMAIL" }]` to ' +
				'wrangler.jsonc and run with the Cloudflare platform proxy (wrangler / vite dev ' +
				'with the platform binding), then onboard the sending domain with ' +
				'`npx wrangler email sending enable <domain>`.'
		);
	}

	const fromEmail = env.EMAIL_FROM;
	if (!fromEmail) {
		throw new Error(
			'EMAIL_FROM is not set. Set it to an address on your onboarded sending domain.'
		);
	}

	const response = await env.EMAIL.send({
		to: opts.to,
		from: { email: fromEmail, name: env.EMAIL_FROM_NAME || 'SaaS Starter' },
		subject: opts.subject,
		html: opts.html,
		text: opts.text
	});

	console.log('Email response:', response);
}

/**
 * A single, deliberately plain branded layout shared by every transactional
 * email. No marketing chrome — a heading, a paragraph, one call-to-action
 * button, and a plaintext fallback of the same URL for clients that block the
 * button or strip HTML.
 */
export function renderActionEmail(input: {
	appName: string;
	heading: string;
	body: string;
	buttonLabel: string;
	url: string;
	footer?: string;
}): { html: string; text: string } {
	const { appName, heading, body, buttonLabel, url, footer } = input;
	const safeFooter = footer ?? 'If you did not request this email, you can safely ignore it.';

	const html = `<!doctype html>
<html>
	<body style="margin:0;background:#f4f4f5;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
		<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e4e4e7;">
			<tr><td style="padding:28px 32px;">
				<p style="margin:0 0 20px;font-size:14px;font-weight:600;color:#71717a;">${appName}</p>
				<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;">${heading}</h1>
				<p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#3f3f46;">${body}</p>
				<a href="${url}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 20px;border-radius:8px;">${buttonLabel}</a>
				<p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#71717a;">Or paste this link into your browser:<br /><a href="${url}" style="color:#3f3f46;word-break:break-all;">${url}</a></p>
				<hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0;" />
				<p style="margin:0;font-size:12px;line-height:1.6;color:#a1a1aa;">${safeFooter}</p>
			</td></tr>
		</table>
	</body>
</html>`;

	const text = `${appName}

${heading}

${body}

${buttonLabel}: ${url}

${safeFooter}`;

	return { html, text };
}
