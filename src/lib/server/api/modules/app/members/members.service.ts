import { and, asc, count, eq } from 'drizzle-orm';
import { Context } from 'hono';

import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
	SuccessResponse
} from '@app/common';
import { createDatabase, type Database } from '../../../database/connection';
import { members } from '../../../database/schemas/organization.schema';
import { roles } from '../../../database/schemas/rbac.schema';
import { memberRemovalViolation, roleChangeViolation, type RuleViolation } from './members.rules';
import type { UpdateMemberRoleDtoType } from './members.dto';

@Injectable()
export class MembersService {
	private db(env: CloudflareBindings): Database {
		return createDatabase(env.DB);
	}

	/** Number of members whose role is the org's Owner role. */
	private async ownerCount(db: Database, organizationId: string): Promise<number> {
		const [row] = await db
			.select({ value: count() })
			.from(members)
			.innerJoin(roles, eq(members.roleId, roles.id))
			.where(and(eq(members.organizationId, organizationId), eq(roles.isOwner, true)));
		return row?.value ?? 0;
	}

	private raise(violation: RuleViolation): never {
		if (violation.status === 409) throw new ConflictException(violation.message);
		throw new ForbiddenException(violation.message);
	}

	// ── list ─────────────────────────────────────────────────────────────────
	async listMembers(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const rows = await db.query.members.findMany({
			where: eq(members.organizationId, organizationId),
			with: {
				user: { columns: { id: true, name: true, email: true, image: true } },
				roleRef: { columns: { id: true, name: true, isOwner: true } }
			},
			orderBy: (m) => [asc(m.createdAt)]
		});

		const data = rows.map((m) => ({
			id: m.id,
			userId: m.userId,
			user: m.user,
			role: m.roleRef
				? { id: m.roleRef.id, name: m.roleRef.name, isOwner: m.roleRef.isOwner }
				: { id: null, name: m.role, isOwner: false },
			joinedAt: m.createdAt
		}));

		return SuccessResponse(c, data);
	}

	// ── change role ─────────────────────────────────────────────────────────────
	async updateMemberRole(c: Context, memberId: string, data: UpdateMemberRoleDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;
		const actorIsOwner = c.get('roleAuth')?.isOwner ?? false;

		const target = await db.query.members.findFirst({
			where: and(eq(members.id, memberId), eq(members.organizationId, organizationId)),
			with: { roleRef: { columns: { isOwner: true } } }
		});
		if (!target) throw new NotFoundException('Member');

		const newRole = await db.query.roles.findFirst({
			where: and(eq(roles.id, data.roleId), eq(roles.organizationId, organizationId))
		});
		if (!newRole) throw new BadRequestException('Role does not belong to this organization');

		const violation = roleChangeViolation({
			newRoleIsOwner: newRole.isOwner,
			targetIsOwner: target.roleRef?.isOwner ?? false,
			ownerCount: await this.ownerCount(db, organizationId),
			actorIsOwner
		});
		if (violation) this.raise(violation);

		const [updated] = await db
			.update(members)
			.set({ roleId: newRole.id, role: newRole.isOwner ? 'owner' : newRole.name })
			.where(eq(members.id, memberId))
			.returning();

		return SuccessResponse(c, { id: updated.id, roleId: updated.roleId }, 'Member role updated');
	}

	// ── remove ────────────────────────────────────────────────────────────────
	async removeMember(c: Context, memberId: string) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;
		const actorIsOwner = c.get('roleAuth')?.isOwner ?? false;

		const target = await db.query.members.findFirst({
			where: and(eq(members.id, memberId), eq(members.organizationId, organizationId)),
			with: { roleRef: { columns: { isOwner: true } } }
		});
		if (!target) throw new NotFoundException('Member');

		const violation = memberRemovalViolation({
			targetIsOwner: target.roleRef?.isOwner ?? false,
			ownerCount: await this.ownerCount(db, organizationId),
			actorIsOwner
		});
		if (violation) this.raise(violation);

		await db.delete(members).where(eq(members.id, memberId));
		return SuccessResponse(c, { id: memberId }, 'Member removed');
	}
}
