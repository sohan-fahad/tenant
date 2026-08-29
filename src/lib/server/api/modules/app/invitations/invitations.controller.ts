import { Context } from 'hono';
import {
	AuthGuard,
	Controller,
	Get,
	Inject,
	OrgGuard,
	PermissionsGuard,
	Post,
	RequirePermission,
	UseGuards,
	ZodValidate
} from '@app/common';
import { InvitationsService } from './invitations.service';
import {
	AcceptInvitationDto,
	type AcceptInvitationDtoType,
	CreateInvitationDto,
	type CreateInvitationDtoType
} from './invitations.dto';

@Controller('/invitations')
@UseGuards(AuthGuard)
export class InvitationsController {
	constructor(
		@Inject(InvitationsService) private readonly invitationsService: InvitationsService
	) {}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('invitations:read')
	@Get()
	async list(c: Context) {
		return this.invitationsService.listInvitations(c);
	}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('members:invite')
	@ZodValidate(CreateInvitationDto)
	@Post()
	async create(c: Context) {
		return this.invitationsService.createInvitation(
			c,
			c.get('validatedData') as CreateInvitationDtoType
		);
	}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('invitations:revoke')
	@Post('/:id/resend')
	async resend(c: Context) {
		return this.invitationsService.resendInvitation(c, c.req.param('id')!);
	}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('invitations:revoke')
	@Post('/:id/revoke')
	async revoke(c: Context) {
		return this.invitationsService.revokeInvitation(c, c.req.param('id')!);
	}

	// Accept only needs a signed-in (verified) user — the token itself scopes the org.
	@ZodValidate(AcceptInvitationDto)
	@Post('/accept')
	async accept(c: Context) {
		return this.invitationsService.acceptInvitation(
			c,
			c.get('validatedData') as AcceptInvitationDtoType
		);
	}
}
