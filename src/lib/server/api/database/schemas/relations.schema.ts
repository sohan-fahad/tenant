import { relations } from 'drizzle-orm';
import { users } from './better-auth.schema';
import { invitations, members, organizations } from './organization.schema';
import { permissions, rolePermissions, roles } from './rbac.schema';

// All `relations()` declarations live in this one file rather than beside their
// tables — as the relation graph grows cross-domain, colocating them would make
// the per-feature schema files import each other in cycles. Table definitions
// stay split by feature; relations are centralised here.

// ─── Organization / member / invitation ──────────────────────────────────────

export const organizationsRelations = relations(organizations, ({ many }) => ({
	members: many(members),
	invitations: many(invitations),
	roles: many(roles),
	permissions: many(permissions)
}));

export const membersRelations = relations(members, ({ one }) => ({
	organization: one(organizations, {
		fields: [members.organizationId],
		references: [organizations.id]
	}),
	user: one(users, { fields: [members.userId], references: [users.id] }),
	// `roleRef` (not `role`) because the table already has a plugin string column `role`.
	roleRef: one(roles, { fields: [members.roleId], references: [roles.id] })
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
	organization: one(organizations, {
		fields: [invitations.organizationId],
		references: [organizations.id]
	}),
	inviter: one(users, { fields: [invitations.inviterId], references: [users.id] }),
	roleRef: one(roles, { fields: [invitations.roleId], references: [roles.id] })
}));

// ─── RBAC ─────────────────────────────────────────────────────────────────────

export const rolesRelations = relations(roles, ({ one, many }) => ({
	organization: one(organizations, {
		fields: [roles.organizationId],
		references: [organizations.id]
	}),
	rolePermissions: many(rolePermissions),
	members: many(members)
}));

export const permissionsRelations = relations(permissions, ({ one, many }) => ({
	organization: one(organizations, {
		fields: [permissions.organizationId],
		references: [organizations.id]
	}),
	rolePermissions: many(rolePermissions)
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
	role: one(roles, { fields: [rolePermissions.roleId], references: [roles.id] }),
	permission: one(permissions, {
		fields: [rolePermissions.permissionId],
		references: [permissions.id]
	})
}));
