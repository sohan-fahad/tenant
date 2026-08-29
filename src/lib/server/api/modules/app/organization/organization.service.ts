import { and, count, desc, eq, gt, inArray, ne } from 'drizzle-orm';
import { Context } from 'hono';

import {
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
	SuccessResponse,
	getActiveMembership,
	getRoleAuthorization,
	type AuthenticatedUser
} from '@app/common';
import { createDatabase, type Database } from '../../../database/connection';
import {
	invitations,
	members,
	organizations,
	type Organization
} from '../../../database/schemas/organization.schema';
import { permissions, rolePermissions, roles } from '../../../database/schemas/rbac.schema';
import { createAuth } from '../../../lib/better-auth/config';
import { forwardSetCookie } from '../../../lib/better-auth/forward-cookies';
import { SYSTEM_PERMISSION_SLUGS } from '../rbac/rbac.constants';
import { seedOrganizationRbac } from '../rbac/rbac.seed';
import { mergeOrgProfile, parseOrgProfile, serializeOrgProfile } from './organization.profile';
import {
	deleteOrganizationViolation,
	leaveOrganizationViolation,
	transferOwnershipViolation,
	type RuleViolation
} from './organization.rules';
import type {
	CheckSlugDtoType,
	CreateOrganizationDtoType,
	TransferOwnershipDtoType,
	UpdateOrganizationDtoType
} from './organization.dto';

@Injectable()
export class OrganizationService {
	private db(env: CloudflareBindings): Database {
		return createDatabase(env.DB);
	}

	private currentUser(c: Context): AuthenticatedUser {
		return c.get('user') as AuthenticatedUser;
	}

	/** Shape an organization row for the client (name/slug + logo + parsed profile). */
	private present(org: Organization) {
		return {
			id: org.id,
			name: org.name,
			slug: org.slug,
			logo: org.logo ?? null,
			profile: parseOrgProfile(org.metadata),
			createdAt: org.createdAt
		};
	}

	private slugify(input: string): string {
		return input
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 40);
	}

	private async uniqueSlug(db: Database, base: string): Promise<string> {
		const seed = base || 'org';
		let candidate = seed;
		for (let attempt = 0; attempt < 20; attempt++) {
			const existing = await db.query.organizations.findFirst({
				where: eq(organizations.slug, candidate),
				columns: { id: true }
			});
			if (!existing) return candidate;
			candidate = `${seed}-${Math.random().toString(36).slice(2, 6)}`;
		}
		throw new ConflictException('Could not generate a unique organization slug');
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

	/**
	 * Switch the session's active organization (or clear it with `null`) and
	 * forward the refreshed cookie so the change is visible immediately.
	 */
	private async setActive(c: Context, organizationId: string | null) {
		const auth = createAuth(c.env as CloudflareBindings, new URL(c.req.url).origin);
		const { headers } = await auth.api.setActiveOrganization({
			body: { organizationId },
			headers: c.req.raw.headers,
			returnHeaders: true
		});
		forwardSetCookie(c, headers);
	}

	/** After leaving/deleting the active org, land on another membership (or none). */
	private async activateFallback(c: Context, userId: string, excludeOrgId: string) {
		const next = await this.db(c.env as CloudflareBindings).query.members.findFirst({
			where: and(eq(members.userId, userId), ne(members.organizationId, excludeOrgId)),
			orderBy: (m) => [desc(m.createdAt)],
			columns: { organizationId: true }
		});
		await this.setActive(c, next?.organizationId ?? null);
	}

	// ── create ───────────────────────────────────────────────────────────────
	async createOrganization(c: Context, data: CreateOrganizationDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);

		const requestedSlug = data.slug ?? this.slugify(data.name);
		if (data.slug) {
			const taken = await db.query.organizations.findFirst({
				where: eq(organizations.slug, data.slug),
				columns: { id: true }
			});
			if (taken) throw new ConflictException('That organization slug is already taken');
		}
		const slug = data.slug ?? (await this.uniqueSlug(db, requestedSlug));

		const metadata = serializeOrgProfile({
			industry: data.industry,
			size: data.size,
			website: data.website,
			description: data.description
		});

		const [org] = await db
			.insert(organizations)
			.values({ name: data.name, slug, logo: data.logo || null, metadata })
			.returning();

		// Seed Owner/Admin/Member roles + permissions, then make the creator an Owner.
		const seeded = await seedOrganizationRbac(db, org.id, user.id);
		await db.insert(members).values({
			organizationId: org.id,
			userId: user.id,
			role: 'owner',
			roleId: seeded.ownerRoleId
		});

		await this.setActive(c, org.id);

		return SuccessResponse(c, this.present(org), 'Organization created', 201);
	}

	// ── list my memberships ────────────────────────────────────────────────────
	async listMyOrganizations(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);
		const activeOrganizationId = c.get('session')?.activeOrganizationId ?? null;

		const rows = await db.query.members.findMany({
			where: eq(members.userId, user.id),
			with: {
				organization: true,
				roleRef: { columns: { id: true, name: true, isOwner: true } }
			},
			orderBy: (m) => [desc(m.createdAt)]
		});

		const data = rows
			.filter((m) => m.organization)
			.map((m) => ({
				id: m.organization!.id,
				name: m.organization!.name,
				slug: m.organization!.slug,
				logo: m.organization!.logo ?? null,
				role: m.roleRef
					? { id: m.roleRef.id, name: m.roleRef.name, isOwner: m.roleRef.isOwner }
					: { id: null, name: m.role, isOwner: false },
				isActive: m.organization!.id === activeOrganizationId
			}));

		return SuccessResponse(c, data);
	}

	// ── current org + caller role + permissions ─────────────────────────────────
	async currentOrganization(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);
		const organizationId = c.get('session')?.activeOrganizationId ?? null;

		const empty = {
			organization: null,
			role: null,
			permissions: [] as string[],
			memberCount: 0,
			pendingInvitationCount: 0
		};
		if (!organizationId) return SuccessResponse(c, empty);

		const org = await db.query.organizations.findFirst({
			where: eq(organizations.id, organizationId)
		});
		const membership = await getActiveMembership(db, user.id, organizationId);
		if (!org || !membership) return SuccessResponse(c, empty);

		const roleAuth = membership.roleId ? await getRoleAuthorization(db, membership.roleId) : null;
		const permissions = roleAuth
			? roleAuth.isOwner
				? SYSTEM_PERMISSION_SLUGS
				: [...roleAuth.slugs]
			: [];

		const role = membership.roleId
			? await db.query.roles.findFirst({
					where: eq(roles.id, membership.roleId),
					columns: { id: true, name: true, isOwner: true }
				})
			: null;

		const [memberCountRow] = await db
			.select({ value: count() })
			.from(members)
			.where(eq(members.organizationId, organizationId));
		const [pendingRow] = await db
			.select({ value: count() })
			.from(invitations)
			.where(
				and(
					eq(invitations.organizationId, organizationId),
					eq(invitations.status, 'pending'),
					gt(invitations.expiresAt, new Date())
				)
			);

		return SuccessResponse(c, {
			organization: this.present(org),
			role: role ?? null,
			permissions,
			memberCount: memberCountRow?.value ?? 0,
			pendingInvitationCount: pendingRow?.value ?? 0
		});
	}

	// ── slug availability ────────────────────────────────────────────────────────
	async checkSlug(c: Context, data: CheckSlugDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const existing = await db.query.organizations.findFirst({
			where: eq(organizations.slug, data.slug),
			columns: { id: true }
		});
		return SuccessResponse(c, { slug: data.slug, available: !existing });
	}

	// ── update active org ───────────────────────────────────────────────────────
	async updateCurrentOrganization(c: Context, data: UpdateOrganizationDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const org = await db.query.organizations.findFirst({
			where: eq(organizations.id, organizationId)
		});
		if (!org) throw new NotFoundException('Organization');

		if (data.slug && data.slug !== org.slug) {
			const taken = await db.query.organizations.findFirst({
				where: eq(organizations.slug, data.slug),
				columns: { id: true }
			});
			if (taken && taken.id !== organizationId) {
				throw new ConflictException('That organization slug is already taken');
			}
		}

		const touchesProfile =
			data.industry !== undefined ||
			data.size !== undefined ||
			data.website !== undefined ||
			data.description !== undefined;

		const [updated] = await db
			.update(organizations)
			.set({
				...(data.name !== undefined && { name: data.name }),
				...(data.slug !== undefined && { slug: data.slug }),
				...(data.logo !== undefined && { logo: data.logo || null }),
				...(touchesProfile && {
					metadata: mergeOrgProfile(org.metadata, {
						industry: data.industry,
						size: data.size,
						website: data.website,
						description: data.description
					})
				})
			})
			.where(eq(organizations.id, organizationId))
			.returning();

		return SuccessResponse(c, this.present(updated), 'Organization updated');
	}

	// ── activate (switch) ────────────────────────────────────────────────────────
	async activateOrganization(c: Context, organizationId: string) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);

		const membership = await getActiveMembership(db, user.id, organizationId);
		if (!membership) throw new NotFoundException('Organization membership');

		await this.setActive(c, organizationId);
		return SuccessResponse(c, { organizationId }, 'Active organization updated');
	}

	// ── transfer ownership ───────────────────────────────────────────────────────
	async transferOwnership(c: Context, data: TransferOwnershipDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);
		const organizationId = c.get('activeOrganizationId')!;
		const actorIsOwner = c.get('roleAuth')?.isOwner ?? false;

		const target = await db.query.members.findFirst({
			where: and(eq(members.id, data.memberId), eq(members.organizationId, organizationId))
		});
		if (!target) throw new NotFoundException('Member');

		const violation = transferOwnershipViolation({
			actorIsOwner,
			targetIsActor: target.userId === user.id
		});
		if (violation) this.raise(violation);

		const ownerRole = await db.query.roles.findFirst({
			where: and(eq(roles.organizationId, organizationId), eq(roles.isOwner, true))
		});
		const adminRole = await db.query.roles.findFirst({
			where: and(
				eq(roles.organizationId, organizationId),
				eq(roles.name, 'Admin'),
				eq(roles.isSystem, true)
			)
		});
		if (!ownerRole || !adminRole) {
			throw new ConflictException('Organization roles are misconfigured');
		}

		const actorMembership = await getActiveMembership(db, user.id, organizationId);
		if (!actorMembership) throw new NotFoundException('Organization membership');

		// Promote the target to Owner and step the outgoing owner down to Admin.
		await db
			.update(members)
			.set({ roleId: ownerRole.id, role: 'owner' })
			.where(eq(members.id, target.id));
		await db
			.update(members)
			.set({ roleId: adminRole.id, role: adminRole.name })
			.where(eq(members.id, actorMembership.id));

		return SuccessResponse(c, { newOwnerId: target.id }, 'Ownership transferred');
	}

	// ── leave the active org ──────────────────────────────────────────────────────
	async leaveOrganization(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);
		const organizationId = c.get('activeOrganizationId')!;
		const membership = c.get('membership')!;

		const actorRole = membership.roleId
			? await db.query.roles.findFirst({
					where: eq(roles.id, membership.roleId),
					columns: { isOwner: true }
				})
			: null;

		const violation = leaveOrganizationViolation({
			actorIsOwner: actorRole?.isOwner ?? false,
			ownerCount: await this.ownerCount(db, organizationId)
		});
		if (violation) this.raise(violation);

		await db.delete(members).where(eq(members.id, membership.id));
		await this.activateFallback(c, user.id, organizationId);

		return SuccessResponse(c, { organizationId }, 'You left the organization');
	}

	// ── delete the active org ───────────────────────────────────────────────────
	async deleteOrganization(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);
		const organizationId = c.get('activeOrganizationId')!;
		const actorIsOwner = c.get('roleAuth')?.isOwner ?? false;

		const violation = deleteOrganizationViolation({ actorIsOwner });
		if (violation) this.raise(violation);

		// Tear the tenant down in FK-dependency order so it works whether or not
		// D1 is enforcing ON DELETE CASCADE for this connection.
		const orgRoles = await db
			.select({ id: roles.id })
			.from(roles)
			.where(eq(roles.organizationId, organizationId));
		const roleIds = orgRoles.map((r) => r.id);
		if (roleIds.length) {
			await db.delete(rolePermissions).where(inArray(rolePermissions.roleId, roleIds));
		}
		await db.delete(invitations).where(eq(invitations.organizationId, organizationId));
		await db.delete(members).where(eq(members.organizationId, organizationId));
		await db.delete(roles).where(eq(roles.organizationId, organizationId));
		await db.delete(permissions).where(eq(permissions.organizationId, organizationId));
		await db.delete(organizations).where(eq(organizations.id, organizationId));

		await this.activateFallback(c, user.id, organizationId);

		return SuccessResponse(c, { id: organizationId }, 'Organization deleted');
	}
}
