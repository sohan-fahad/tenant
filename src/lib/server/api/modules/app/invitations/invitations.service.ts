import { and, desc, eq } from 'drizzle-orm';
import { Context } from 'hono';

import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
	SuccessResponse,
	getActiveMembership,
	type AuthenticatedUser
} from '@app/common';
import { createDatabase, type Database } from '../../../database/connection';
import { users } from '../../../database/schemas/better-auth.schema';
import { invitations, members, organizations } from '../../../database/schemas/organization.schema';
import { roles } from '../../../database/schemas/rbac.schema';
import { createAuth } from '../../../lib/better-auth/config';
import { forwardSetCookie } from '../../../lib/better-auth/forward-cookies';
import { renderActionEmail } from '../../../../email/send-email';
import { enqueueTask, TaskType } from '../../../../queue/task-queue';
import { computeInvitationStatus, isPendingActive } from './invitations.status';
import type { AcceptInvitationDtoType, CreateInvitationDtoType } from './invitations.dto';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class InvitationsService {
	private db(env: CloudflareBindings): Database {
		return createDatabase(env.DB);
	}

	private currentUser(c: Context): AuthenticatedUser {
		return c.get('user') as AuthenticatedUser;
	}

	private async setActive(c: Context, organizationId: string) {
		const auth = createAuth(c.env as CloudflareBindings, new URL(c.req.url).origin);
		const { headers } = await auth.api.setActiveOrganization({
			body: { organizationId },
			headers: c.req.raw.headers,
			returnHeaders: true
		});
		forwardSetCookie(c, headers);
	}

	private async sendInviteEmail(
		c: Context,
		orgName: string,
		roleName: string,
		email: string,
		token: string
	) {
		const env = c.env as CloudflareBindings;
		const origin = env.BETTER_AUTH_URL ?? new URL(c.req.url).origin;
		const url = `${origin}/accept-invite?token=${encodeURIComponent(token)}`;
		const appName = env.EMAIL_FROM_NAME || 'Tenet';
		const { html, text } = renderActionEmail({
			appName,
			heading: `You've been invited to ${orgName}`,
			body: `You've been invited to join ${orgName} as ${roleName}. Accept the invitation to get started. This link expires in 7 days.`,
			buttonLabel: 'Accept invitation',
			url
		});
		await enqueueTask(env, {
			type: TaskType.SendEmail,
			payload: { to: email, subject: `You've been invited to ${orgName}`, html, text }
		});
	}

	// ── list ─────────────────────────────────────────────────────────────────
	async listInvitations(c: Context) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;
		const now = new Date();

		const rows = await db.query.invitations.findMany({
			where: eq(invitations.organizationId, organizationId),
			with: {
				roleRef: { columns: { id: true, name: true } },
				inviter: { columns: { name: true, email: true } }
			},
			orderBy: (i) => [desc(i.createdAt)]
		});

		const data = rows.map((i) => ({
			id: i.id,
			email: i.email,
			role: i.roleRef ? { id: i.roleRef.id, name: i.roleRef.name } : { id: null, name: i.role },
			status: computeInvitationStatus(i.status, i.expiresAt, now),
			createdAt: i.createdAt,
			expiresAt: i.expiresAt,
			invitedBy: i.inviter?.name ?? i.inviter?.email ?? null
		}));

		return SuccessResponse(c, data);
	}

	// ── create ────────────────────────────────────────────────────────────────
	async createInvitation(c: Context, data: CreateInvitationDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;
		const user = this.currentUser(c);
		const email = data.email.trim().toLowerCase();

		const role = await db.query.roles.findFirst({
			where: and(eq(roles.id, data.roleId), eq(roles.organizationId, organizationId))
		});
		if (!role) throw new BadRequestException('Role does not belong to this organization');
		if (role.isOwner) throw new ForbiddenException('You cannot invite someone into the Owner role');

		// Already an active member?
		const invitee = await db.query.users.findFirst({ where: eq(users.email, email) });
		if (invitee) {
			const membership = await getActiveMembership(db, invitee.id, organizationId);
			if (membership)
				throw new ConflictException('That email is already a member of this organization');
		}

		// Don't duplicate an active pending invite.
		const existing = await db.query.invitations.findFirst({
			where: and(eq(invitations.organizationId, organizationId), eq(invitations.email, email))
		});
		if (existing && isPendingActive(existing.status, existing.expiresAt)) {
			throw new ConflictException(
				'A pending invitation already exists for this email — resend it instead',
				{ invitationId: existing.id }
			);
		}

		const [invitation] = await db
			.insert(invitations)
			.values({
				organizationId,
				email,
				role: role.name,
				roleId: role.id,
				status: 'pending',
				expiresAt: new Date(Date.now() + INVITE_TTL_MS),
				inviterId: user.id
			})
			.returning();

		const org = await db.query.organizations.findFirst({
			where: eq(organizations.id, organizationId),
			columns: { name: true }
		});
		await this.sendInviteEmail(c, org?.name ?? 'the organization', role.name, email, invitation.id);

		return SuccessResponse(c, invitation, 'Invitation sent', 201);
	}

	// ── resend ───────────────────────────────────────────────────────────────
	async resendInvitation(c: Context, id: string) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const invitation = await db.query.invitations.findFirst({
			where: and(eq(invitations.id, id), eq(invitations.organizationId, organizationId)),
			with: { roleRef: { columns: { name: true } } }
		});
		if (!invitation) throw new NotFoundException('Invitation');
		if (invitation.status !== 'pending') {
			throw new BadRequestException('Only pending invitations can be resent');
		}

		await db
			.update(invitations)
			.set({ expiresAt: new Date(Date.now() + INVITE_TTL_MS) })
			.where(eq(invitations.id, id));

		const org = await db.query.organizations.findFirst({
			where: eq(organizations.id, organizationId),
			columns: { name: true }
		});
		await this.sendInviteEmail(
			c,
			org?.name ?? 'the organization',
			invitation.roleRef?.name ?? invitation.role ?? 'member',
			invitation.email,
			invitation.id
		);

		return SuccessResponse(c, { id }, 'Invitation resent');
	}

	// ── revoke ───────────────────────────────────────────────────────────────
	async revokeInvitation(c: Context, id: string) {
		const db = this.db(c.env as CloudflareBindings);
		const organizationId = c.get('activeOrganizationId')!;

		const invitation = await db.query.invitations.findFirst({
			where: and(eq(invitations.id, id), eq(invitations.organizationId, organizationId))
		});
		if (!invitation) throw new NotFoundException('Invitation');
		if (invitation.status !== 'pending') {
			throw new BadRequestException('Only pending invitations can be revoked');
		}

		await db.update(invitations).set({ status: 'revoked' }).where(eq(invitations.id, id));
		return SuccessResponse(c, { id }, 'Invitation revoked');
	}

	// ── accept ───────────────────────────────────────────────────────────────
	async acceptInvitation(c: Context, data: AcceptInvitationDtoType) {
		const db = this.db(c.env as CloudflareBindings);
		const user = this.currentUser(c);

		const invitation = await db.query.invitations.findFirst({
			where: eq(invitations.id, data.token)
		});
		if (!invitation) throw new NotFoundException('Invitation');

		const effective = computeInvitationStatus(invitation.status, invitation.expiresAt);
		if (effective !== 'pending') {
			throw new ConflictException(`This invitation is ${effective}`);
		}

		if ((user.email ?? '').toLowerCase() !== invitation.email.toLowerCase()) {
			throw new ForbiddenException('This invitation was sent to a different email address');
		}

		// Already a member → success + switch active org.
		const existing = await getActiveMembership(db, user.id, invitation.organizationId);
		if (existing) {
			await db
				.update(invitations)
				.set({ status: 'accepted' })
				.where(eq(invitations.id, invitation.id));
			await this.setActive(c, invitation.organizationId);
			return SuccessResponse(
				c,
				{ organizationId: invitation.organizationId },
				'You are already a member of this organization'
			);
		}

		const role = invitation.roleId
			? await db.query.roles.findFirst({
					where: and(
						eq(roles.id, invitation.roleId),
						eq(roles.organizationId, invitation.organizationId)
					)
				})
			: null;

		await db.insert(members).values({
			organizationId: invitation.organizationId,
			userId: user.id,
			role: role?.name ?? invitation.role ?? 'member',
			roleId: invitation.roleId ?? null
		});
		await db
			.update(invitations)
			.set({ status: 'accepted' })
			.where(eq(invitations.id, invitation.id));
		await this.setActive(c, invitation.organizationId);

		return SuccessResponse(
			c,
			{ organizationId: invitation.organizationId },
			'Invitation accepted',
			201
		);
	}
}
