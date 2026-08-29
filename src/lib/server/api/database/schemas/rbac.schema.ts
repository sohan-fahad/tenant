import { sql } from 'drizzle-orm';
import { integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { id } from './_shared';
import { auditCols } from './better-auth.schema';
import { organizations } from './organization.schema';

// ─── RBAC (roles, permissions, role→permission) ──────────────────────────────
// The reason this starter exists. Authorization = "does this member's role in the
// active organization include permission `resource:action`?" — never a hardcoded
// role name. Relations live in relations.schema.ts.

/**
 * Permission catalog. `organizationId = null` means a **system** permission (the
 * global catalog seeded in every environment). A non-null `organizationId` is an
 * org-defined custom permission. System rows have `isSystem = true` and cannot be
 * deleted or have their slug changed.
 *
 * Two unique indexes enforce slug uniqueness per scope: one over
 * (organizationId, slug) for org rows, and a partial index over (slug) where the
 * org is null so system slugs stay globally unique (SQLite treats NULLs as
 * distinct, so a plain composite index would not dedupe system rows).
 */
export const permissions = sqliteTable(
	'permissions',
	{
		id: id(),
		organizationId: text('organization_id').references(() => organizations.id, {
			onDelete: 'cascade'
		}),
		slug: text('slug').notNull(),
		name: text('name').notNull(),
		description: text('description'),
		isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
		...auditCols()
	},
	(t) => [
		uniqueIndex('permissions_org_slug_unq').on(t.organizationId, t.slug),
		uniqueIndex('permissions_system_slug_unq')
			.on(t.slug)
			.where(sql`${t.organizationId} is null`)
	]
);

/**
 * Roles are always per-organization. Owner/Admin/Member are seeded per org with
 * `isSystem = true`; exactly one role per org carries `isOwner = true`.
 */
export const roles = sqliteTable(
	'roles',
	{
		id: id(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		description: text('description'),
		isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
		isOwner: integer('is_owner', { mode: 'boolean' }).notNull().default(false),
		...auditCols()
	},
	(t) => [uniqueIndex('roles_org_name_unq').on(t.organizationId, t.name)]
);

/** Join table: assigning a permission to a role is inserting a row here. */
export const rolePermissions = sqliteTable(
	'role_permissions',
	{
		roleId: text('role_id')
			.notNull()
			.references(() => roles.id, { onDelete: 'cascade' }),
		permissionId: text('permission_id')
			.notNull()
			.references(() => permissions.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.roleId, t.permissionId] })]
);

export type Permission = typeof permissions.$inferSelect;
export type NewPermission = typeof permissions.$inferInsert;
export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;
export type RolePermission = typeof rolePermissions.$inferSelect;
