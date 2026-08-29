import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { organization } from 'better-auth/plugins';
import { drizzle } from 'drizzle-orm/d1';

import {
	accounts,
	sessions,
	users,
	verifications
} from '../../database/schemas/better-auth.schema';
import { invitations, members, organizations } from '../../database/schemas/organization.schema';
import { enqueueTask, TaskType } from '../../../queue/task-queue';
import { betterAuthOptions } from './options';

/**
 * Reads secret/baseURL from the per-request `env` (CloudflareBindings) rather
 * than a module singleton — SvelteKit-on-Workers only exposes bindings via
 * `event.platform.env`, and D1 is request-scoped, so the auth instance is too.
 *
 * `requestOrigin` is trusted alongside the configured baseURL so Better Auth's
 * CSRF check never rejects a legitimate login because BETTER_AUTH_URL differs
 * from the host actually being served (dev, workers.dev, custom domain).
 *
 * Transactional mail (verification, password reset) is handed to the task queue
 * via `enqueueTask()`; the queue consumer renders + sends it through Cloudflare
 * Email Sending — see src/lib/server/queue/ and src/lib/server/email/send-email.ts.
 * Google login is enabled only when both GOOGLE_CLIENT_ID and
 * GOOGLE_CLIENT_SECRET are set, so an unconfigured dev environment simply hides
 * the Google button instead of crashing.
 */
export const createAuth = (env: CloudflareBindings, requestOrigin?: string) => {
	const baseURL = env.BETTER_AUTH_URL ?? requestOrigin;

	const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

	return betterAuth({
		...betterAuthOptions,
		baseURL,
		secret: env.BETTER_AUTH_SECRET ?? 'dev-secret-change-me',
		trustedOrigins: [...new Set([baseURL, requestOrigin].filter(Boolean) as string[])],
		emailAndPassword: {
			...betterAuthOptions.emailAndPassword,
			sendResetPassword: async ({ user, url }) => {
				await enqueueTask(env, {
					type: TaskType.ResetPasswordEmail,
					payload: { email: user.email, url }
				});
			}
		},
		emailVerification: {
			...betterAuthOptions.emailVerification,
			sendVerificationEmail: async ({ user, url }) => {
				await enqueueTask(env, {
					type: TaskType.VerificationEmail,
					payload: { email: user.email, url }
				});
			}
		},
		...(googleEnabled && {
			socialProviders: {
				google: {
					clientId: env.GOOGLE_CLIENT_ID as string,
					clientSecret: env.GOOGLE_CLIENT_SECRET as string
				}
			}
		}),
		// The organization plugin gives the session an `activeOrganizationId` and the
		// `setActiveOrganization` API (which refreshes the session cookie on switch).
		// Org / member / invitation rows are written directly with Drizzle by our
		// services (they layer RBAC `roleId`), so the plugin is not configured with
		// invitation email — that is handled in the invitation service.
		plugins: [organization()],
		database: drizzleAdapter(drizzle(env.DB), {
			provider: 'sqlite',
			schema: {
				user: users,
				session: sessions,
				account: accounts,
				verification: verifications,
				organization: organizations,
				member: members,
				invitation: invitations
			}
		})
	});
};

export type AuthInstance = ReturnType<typeof createAuth>;

export default createAuth;
