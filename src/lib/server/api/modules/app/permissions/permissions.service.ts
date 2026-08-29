import { and, asc, eq, isNull, or } from 'drizzle-orm';
import { Context } from 'hono';

import {
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
	SuccessResponse,
	type AuthenticatedUser
} from '@app/common';
import { createDatabase, type Database } from '../../../database/connection';
import { permissions } from '../../../database/schemas/rbac.schema';
import { SYSTEM_PERMISSION_SLUGS } from '../rbac/rbac.constants';
import { ensureSystemPermissions } from '../rbac/rbac.seed';
import type { CreatePermissionDtoType, UpdatePermissionDtoType } from './permissions.dto';

@Injectable()
export class PermissionsService {
	private db(env: CloudflareBindings): Database {
		return createDatabase(env.DB);
	}

	private currentUser(c: Context): AuthenticatedUser {
		return c.get('user') as AuthenticatedUser;
	}

	// ── list (system + this org's custom) ────────────────────────────────────────
	async listPermissions(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		// Make sure the system catalog exists even for the very first read.
		await ensureSystemPermissions(db);

		const rows = await db
			.select({
				id: permissions.id,
				organizationId: permissions.organizationId,
				slug: permissions.slug,
				name: permissions.name,
				description: permissions.description,
				isSystem: permissions.isSystem
			})
			.from(permissions)
			.where(or(isNull(permissions.organizationId), eq(permissions.organizationId, organizationId)))
			.orderBy(asc(permissions.slug));

		return SuccessResponse(c, rows);
	}

	// ── create (custom, org-scoped) ──────────────────────────────────────────────
	async createPermission(c: Context, data: CreatePermissionDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		if (SYSTEM_PERMISSION_SLUGS.includes(data.slug)) {
			throw new ConflictException('That slug collides with a system permission');
		}
		const clash = await db.query.permissions.findFirst({
			where: and(eq(permissions.organizationId, organizationId), eq(permissions.slug, data.slug)),
			columns: { id: true }
		});
		if (clash) throw new ConflictException('A permission with that slug already exists');

		const [permission] = await db
			.insert(permissions)
			.values({
				organizationId,
				slug: data.slug,
				name: data.name,
				description: data.description ?? null,
				isSystem: false,
				createdById: this.currentUser(c).id
			})
			.returning();

		return SuccessResponse(c, permission, 'Permission created', 201);
	}

	// ── update (custom only) ─────────────────────────────────────────────────────
	async updatePermission(c: Context, id: string, data: UpdatePermissionDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const permission = await db.query.permissions.findFirst({ where: eq(permissions.id, id) });
		if (!permission) throw new NotFoundException('Permission');
		if (permission.isSystem) throw new ForbiddenException('System permissions cannot be edited');
		if (permission.organizationId !== organizationId) throw new NotFoundException('Permission');

		const [updated] = await db
			.update(permissions)
			.set({
				...(data.name !== undefined && { name: data.name }),
				...(data.description !== undefined && { description: data.description ?? null }),
				updatedById: this.currentUser(c).id,
				updatedAt: new Date()
			})
			.where(eq(permissions.id, id))
			.returning();

		return SuccessResponse(c, updated, 'Permission updated');
	}

	// ── delete (custom only) ─────────────────────────────────────────────────────
	async deletePermission(c: Context, id: string) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const permission = await db.query.permissions.findFirst({ where: eq(permissions.id, id) });
		if (!permission) throw new NotFoundException('Permission');
		if (permission.isSystem) throw new ForbiddenException('System permissions cannot be deleted');
		if (permission.organizationId !== organizationId) throw new NotFoundException('Permission');

		await db.delete(permissions).where(eq(permissions.id, id));
		return SuccessResponse(c, { id }, 'Permission deleted');
	}
}
