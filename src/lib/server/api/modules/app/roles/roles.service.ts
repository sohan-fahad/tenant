import { and, asc, count, eq, inArray, isNull, or } from 'drizzle-orm';
import { Context } from 'hono';

import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
	SuccessResponse,
	type AuthenticatedUser
} from '@app/common';
import { createDatabase, type Database } from '../../../database/connection';
import { members } from '../../../database/schemas/organization.schema';
import { permissions, rolePermissions, roles } from '../../../database/schemas/rbac.schema';
import type { AssignPermissionsDtoType, CreateRoleDtoType, UpdateRoleDtoType } from './roles.dto';

@Injectable()
export class RolesService {
	private db(env: CloudflareBindings): Database {
		return createDatabase(env.DB);
	}

	private currentUser(c: Context): AuthenticatedUser {
		return c.get('user') as AuthenticatedUser;
	}

	// ── list ─────────────────────────────────────────────────────────────────
	async listRoles(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const rows = await db.query.roles.findMany({
			where: eq(roles.organizationId, organizationId),
			with: {
				rolePermissions: { columns: { permissionId: true } },
				members: { columns: { id: true } }
			},
			orderBy: (r) => [asc(r.createdAt)]
		});

		const data = rows.map((r) => ({
			id: r.id,
			name: r.name,
			description: r.description,
			isSystem: r.isSystem,
			isOwner: r.isOwner,
			permissionCount: r.rolePermissions.length,
			memberCount: r.members.length
		}));

		return SuccessResponse(c, data);
	}

	// ── detail (role + assigned permission ids) ──────────────────────────────────
	async getRole(c: Context, id: string) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const role = await db.query.roles.findFirst({
			where: and(eq(roles.id, id), eq(roles.organizationId, organizationId)),
			with: {
				rolePermissions: { columns: { permissionId: true } },
				members: { columns: { id: true } }
			}
		});
		if (!role) throw new NotFoundException('Role');

		return SuccessResponse(c, {
			id: role.id,
			name: role.name,
			description: role.description,
			isSystem: role.isSystem,
			isOwner: role.isOwner,
			permissionCount: role.rolePermissions.length,
			memberCount: role.members.length,
			permissionIds: role.rolePermissions.map((rp) => rp.permissionId)
		});
	}

	// ── create ────────────────────────────────────────────────────────────────
	async createRole(c: Context, data: CreateRoleDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const clash = await db.query.roles.findFirst({
			where: and(eq(roles.organizationId, organizationId), eq(roles.name, data.name)),
			columns: { id: true }
		});
		if (clash) throw new ConflictException('A role with that name already exists');

		const [role] = await db
			.insert(roles)
			.values({
				organizationId,
				name: data.name,
				description: data.description ?? null,
				isSystem: false,
				isOwner: false,
				createdById: this.currentUser(c).id
			})
			.returning();

		return SuccessResponse(c, role, 'Role created', 201);
	}

	// ── update ───────────────────────────────────────────────────────────────
	async updateRole(c: Context, id: string, data: UpdateRoleDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const role = await db.query.roles.findFirst({
			where: and(eq(roles.id, id), eq(roles.organizationId, organizationId))
		});
		if (!role) throw new NotFoundException('Role');
		if (role.isSystem) throw new ForbiddenException('System roles cannot be edited');

		if (data.name && data.name !== role.name) {
			const clash = await db.query.roles.findFirst({
				where: and(eq(roles.organizationId, organizationId), eq(roles.name, data.name)),
				columns: { id: true }
			});
			if (clash) throw new ConflictException('A role with that name already exists');
		}

		const [updated] = await db
			.update(roles)
			.set({
				...(data.name !== undefined && { name: data.name }),
				...(data.description !== undefined && { description: data.description ?? null }),
				updatedById: this.currentUser(c).id,
				updatedAt: new Date()
			})
			.where(eq(roles.id, id))
			.returning();

		return SuccessResponse(c, updated, 'Role updated');
	}

	// ── delete ───────────────────────────────────────────────────────────────
	async deleteRole(c: Context, id: string) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const role = await db.query.roles.findFirst({
			where: and(eq(roles.id, id), eq(roles.organizationId, organizationId))
		});
		if (!role) throw new NotFoundException('Role');
		if (role.isSystem) throw new ForbiddenException('System roles cannot be deleted');

		const [memberRow] = await db
			.select({ value: count() })
			.from(members)
			.where(eq(members.roleId, id));
		if ((memberRow?.value ?? 0) > 0) {
			throw new ConflictException('This role still has members — reassign them before deleting');
		}

		await db.delete(roles).where(eq(roles.id, id));
		return SuccessResponse(c, { id }, 'Role deleted');
	}

	// ── assign permissions (replace-set) ─────────────────────────────────────────
	async assignPermissions(c: Context, id: string, data: AssignPermissionsDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const role = await db.query.roles.findFirst({
			where: and(eq(roles.id, id), eq(roles.organizationId, organizationId))
		});
		if (!role) throw new NotFoundException('Role');
		if (role.isOwner) {
			throw new ForbiddenException(
				'The Owner role always has every permission and cannot be edited'
			);
		}

		const requested = [...new Set(data.permissionIds)];
		let validIds: string[] = [];
		if (requested.length > 0) {
			// A permission is assignable if it is a system permission (org null) or
			// belongs to this organization.
			const valid = await db
				.select({ id: permissions.id })
				.from(permissions)
				.where(
					and(
						inArray(permissions.id, requested),
						or(isNull(permissions.organizationId), eq(permissions.organizationId, organizationId))
					)
				);
			validIds = valid.map((p) => p.id);
			if (validIds.length !== requested.length) {
				throw new BadRequestException(
					'One or more permissions are not available to this organization'
				);
			}
		}

		await db.delete(rolePermissions).where(eq(rolePermissions.roleId, id));
		// Chunk to stay under D1's 100-bound-parameter-per-statement limit (2 cols/row).
		for (let i = 0; i < validIds.length; i += 40) {
			const batch = validIds.slice(i, i + 40);
			await db
				.insert(rolePermissions)
				.values(batch.map((permissionId) => ({ roleId: id, permissionId })));
		}

		return SuccessResponse(c, { id, permissionIds: validIds }, 'Permissions updated');
	}
}
