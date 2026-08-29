import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { createdAt, id, updatedAt } from './_shared';

// ─── USER & AUTH (Better Auth manages sessions/accounts) ─────────────────────
// Regenerate with `pnpm auth:gen` after changing Better Auth plugin config.
//
// There is intentionally NO global `role` column: a user's authorization is
// their membership + role inside the active organization (see organization /
// rbac schemas). Adding a `users.role` school enum here is forbidden.

export const users = sqliteTable('users', {
	id: id(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
	image: text('image'),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const sessions = sqliteTable('sessions', {
	id: id(),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
	token: text('token').notNull().unique(),
	createdAt: createdAt(),
	updatedAt: updatedAt(),
	ipAddress: text('ip_address'),
	userAgent: text('user_agent'),
	userId: text('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	// Added by the better-auth organization plugin: the tenant the session is
	// currently acting on. Set via `auth.api.setActiveOrganization`.
	activeOrganizationId: text('active_organization_id')
});

export const accounts = sqliteTable('accounts', {
	id: id(),
	accountId: text('account_id').notNull(),
	providerId: text('provider_id').notNull(),
	userId: text('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	accessToken: text('access_token'),
	refreshToken: text('refresh_token'),
	idToken: text('id_token'),
	accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp' }),
	refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp' }),
	scope: text('scope'),
	password: text('password'),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const verifications = sqliteTable('verifications', {
	id: id(),
	identifier: text('identifier').notNull(),
	value: text('value').notNull(),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
	updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date())
});

/**
 * Soft-delete audit columns spread into each app table.
 *
 * Lives here rather than in `_shared.ts` because every one of its columns is a
 * foreign key to `users` — colocating it keeps the schema import graph acyclic
 * (`_shared` -> `better-auth.schema` -> every feature schema).
 */
export const auditCols = () => ({
	createdAt: createdAt(),
	updatedAt: updatedAt(),
	createdById: text('created_by_id').references(() => users.id),
	updatedById: text('updated_by_id').references(() => users.id),
	deletedById: text('deleted_by_id').references(() => users.id),
	deletedAt: integer('deleted_at', { mode: 'timestamp' }),
	deletedReason: text('deleted_reason')
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
