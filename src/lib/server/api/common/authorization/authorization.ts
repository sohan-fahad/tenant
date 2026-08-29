import { and, eq } from 'drizzle-orm';
import type { Database } from '../../database/connection';
import { members } from '../../database/schemas/organization.schema';
import { roles } from '../../database/schemas/rbac.schema';
import type { ActiveMembership, RoleAuthorization } from '../../context';

/**
 * The caller's membership in a given organization, or null if they are not a
 * member. Used by `OrgGuard` and by services that need last-owner checks.
 */
export async function getActiveMembership(
	db: Database,
	userId: string,
	organizationId: string
): Promise<ActiveMembership | null> {
	const row = await db.query.members.findFirst({
		where: and(eq(members.userId, userId), eq(members.organizationId, organizationId))
	});
	if (!row) return null;
	return {
		id: row.id,
		organizationId: row.organizationId,
		userId: row.userId,
		role: row.role,
		roleId: row.roleId ?? null
	};
}

/**
 * Resolve a role to its `isOwner` flag and the set of permission slugs it grants.
 * `PermissionsGuard` caches the result on the request context.
 */
export async function getRoleAuthorization(
	db: Database,
	roleId: string
): Promise<RoleAuthorization | null> {
	const role = await db.query.roles.findFirst({
		where: eq(roles.id, roleId),
		with: {
			rolePermissions: { with: { permission: { columns: { slug: true } } } }
		}
	});
	if (!role) return null;
	const slugs = new Set(role.rolePermissions.map((rp) => rp.permission.slug));
	return { roleId, isOwner: role.isOwner, slugs };
}

/**
 * Which of the `required` permission slugs the role is missing. An Owner role is
 * never missing anything. Pure so `PermissionsGuard` and tests share one rule.
 */
export function missingPermissions(
	auth: Pick<RoleAuthorization, 'isOwner' | 'slugs'>,
	required: string[]
): string[] {
	if (auth.isOwner) return [];
	return required.filter((slug) => !auth.slugs.has(slug));
}

/** True when the role satisfies every required permission slug. */
export function hasAllPermissions(
	auth: Pick<RoleAuthorization, 'isOwner' | 'slugs'>,
	required: string[]
): boolean {
	return missingPermissions(auth, required).length === 0;
}
