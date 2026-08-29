import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { createdAt, id } from './_shared';
import { users } from './better-auth.schema';

// ─── ORGANIZATION / MEMBER / INVITATION ───────────────────────────────────────
// These are the better-auth **organization** plugin tables. The plugin owns the
// schema shape (field names must stay as the plugin expects: organizationId,
// userId, inviterId, status, expiresAt, …) and the session `activeOrganizationId`
// field. Our RBAC layers a `roleId` (→ roles.id) onto member + invitation; those
// are plain text columns (relation declared in relations.schema.ts) so this file
// never has to import rbac.schema.ts (which would create an import cycle).
//
// Persistence of these rows is done directly with Drizzle in our org/member/
// invitation services; the plugin is used for the active-org session field and
// `setActiveOrganization` (which refreshes the session cookie on switch).

export const organizations = sqliteTable('organizations', {
	id: id(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	logo: text('logo'),
	metadata: text('metadata'),
	createdAt: createdAt()
});

export const members = sqliteTable('members', {
	id: id(),
	organizationId: text('organization_id')
		.notNull()
		.references(() => organizations.id, { onDelete: 'cascade' }),
	userId: text('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	// The plugin's own string role (mirror of the system slug: owner|admin|member).
	role: text('role').notNull().default('member'),
	// Our dynamic-RBAC role for this membership (→ roles.id). Nullable at the column
	// level, but always set by the create-org / accept-invite services.
	roleId: text('role_id'),
	createdAt: createdAt()
});

export const INVITATION_STATUSES = [
	'pending',
	'accepted',
	'expired',
	'revoked',
	'rejected'
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const invitations = sqliteTable('invitations', {
	id: id(),
	organizationId: text('organization_id')
		.notNull()
		.references(() => organizations.id, { onDelete: 'cascade' }),
	email: text('email').notNull(),
	// Plugin string role (kept for compatibility) + our RBAC target role id.
	role: text('role'),
	roleId: text('role_id'),
	status: text('status', { enum: INVITATION_STATUSES }).notNull().default('pending'),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
	inviterId: text('inviter_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	createdAt: createdAt()
});

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
export type Member = typeof members.$inferSelect;
export type NewMember = typeof members.$inferInsert;
export type Invitation = typeof invitations.$inferSelect;
export type NewInvitation = typeof invitations.$inferInsert;
