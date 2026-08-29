import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../../../database/connection';
import { permissions, rolePermissions, roles } from '../../../database/schemas/rbac.schema';
import { resolveRolePermissionSlugs, SYSTEM_PERMISSIONS, SYSTEM_ROLES } from './rbac.constants';

/**
 * D1 caps a single statement at 100 bound parameters. Multi-row inserts have to
 * be chunked so `<rows> × <bound cols>` stays under that ceiling (e.g. the 21
 * system permissions at 8 bound columns each would be 168 params in one insert).
 */
function chunk<T>(items: T[], size: number): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
	return out;
}

/**
 * Idempotently insert any missing **system** permissions (organizationId = null).
 * Safe to call on every org creation — only the rows that don't exist yet are
 * written, so the global catalog converges without duplicates.
 */
export async function ensureSystemPermissions(db: Database): Promise<void> {
	const existing = await db
		.select({ slug: permissions.slug })
		.from(permissions)
		.where(isNull(permissions.organizationId));
	const have = new Set(existing.map((r) => r.slug));

	const missing = SYSTEM_PERMISSIONS.filter((p) => !have.has(p.slug));
	if (missing.length === 0) return;

	// 8 bound columns per row (id, organizationId, slug, name, description,
	// isSystem, createdAt, updatedAt) → keep batches ≤ 12 rows to stay under 100.
	for (const batch of chunk(missing, 10)) {
		await db.insert(permissions).values(
			batch.map((p) => ({
				organizationId: null,
				slug: p.slug,
				name: p.name,
				description: p.description,
				isSystem: true
			}))
		);
	}
}

export interface SeededRoles {
	ownerRoleId: string;
	adminRoleId: string;
	memberRoleId: string;
	roleIdByName: Record<string, string>;
}

/**
 * Clone the default Owner / Admin / Member roles onto a new organization and
 * attach their permission sets. Returns the seeded role ids so the caller can
 * make the creator an Owner. Assumes the system permission catalog exists
 * (call `ensureSystemPermissions` first — done here).
 */
export async function seedOrganizationRbac(
	db: Database,
	organizationId: string,
	actorUserId: string
): Promise<SeededRoles> {
	await ensureSystemPermissions(db);

	// slug -> permission id for this environment's system catalog.
	const systemPerms = await db
		.select({ id: permissions.id, slug: permissions.slug })
		.from(permissions)
		.where(isNull(permissions.organizationId));
	const idBySlug = new Map(systemPerms.map((p) => [p.slug, p.id]));

	const insertedRoles = await db
		.insert(roles)
		.values(
			SYSTEM_ROLES.map((r) => ({
				organizationId,
				name: r.name,
				description: r.description,
				isSystem: true,
				isOwner: r.isOwner,
				createdById: actorUserId
			}))
		)
		.returning({ id: roles.id, name: roles.name });

	const roleIdByName: Record<string, string> = {};
	for (const r of insertedRoles) roleIdByName[r.name] = r.id;

	// Build role_permissions rows.
	const rolePermRows: { roleId: string; permissionId: string }[] = [];
	for (const seed of SYSTEM_ROLES) {
		const roleId = roleIdByName[seed.name];
		const slugs = resolveRolePermissionSlugs(seed);
		for (const slug of slugs) {
			const permissionId = idBySlug.get(slug);
			if (permissionId) rolePermRows.push({ roleId, permissionId });
		}
	}
	// 2 bound columns per row → 40 rows = 80 params, safely under the D1 limit.
	for (const batch of chunk(rolePermRows, 40)) {
		await db.insert(rolePermissions).values(batch);
	}

	return {
		ownerRoleId: roleIdByName['Owner'],
		adminRoleId: roleIdByName['Admin'],
		memberRoleId: roleIdByName['Member'],
		roleIdByName
	};
}

/** True if a role id belongs to the given org's Owner role. */
export async function isOwnerRole(
	db: Database,
	organizationId: string,
	roleId: string
): Promise<boolean> {
	const role = await db.query.roles.findFirst({
		where: and(eq(roles.id, roleId), eq(roles.organizationId, organizationId))
	});
	return Boolean(role?.isOwner);
}
