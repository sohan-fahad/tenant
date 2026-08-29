import type { BetterAuthOptions } from 'better-auth';

/**
 * Provider-agnostic Better Auth config shared by the runtime instance
 * (`config.ts`) and the schema-generator instance (`cli.config.ts`).
 * Anything needing `env` (secret, baseURL, database, email callbacks, Google
 * provider) is applied in config.ts.
 *
 * Authorization is NOT a global `users.role` column any more — a user's
 * permissions come from their membership + role inside the active organization
 * (see the RBAC module). The old school `role` additionalField has been removed.
 */
export const betterAuthOptions = {
	emailAndPassword: {
		enabled: true,
		// Email/password users must verify before a session lets them into the app.
		// The `sendVerificationEmail` / `sendResetPassword` handlers live in
		// config.ts because they need `env.EMAIL`.
		requireEmailVerification: true
	},
	emailVerification: {
		// Fire the verification email automatically on sign-up, and sign the user
		// in once they click through.
		sendOnSignUp: true,
		autoSignInAfterVerification: true
	},
	session: {
		expiresIn: 60 * 60 * 24 * 7, // 7 days
		cookieCache: {
			enabled: true,
			maxAge: 60 * 5
		}
	}
} satisfies Omit<BetterAuthOptions, 'database'>;
