import { Context } from 'hono';
import {
	AuthGuard,
	Controller,
	Delete,
	Get,
	Inject,
	OrgGuard,
	Patch,
	PermissionsGuard,
	RequirePermission,
	UseGuards,
	ZodValidate
} from '@app/common';
import { MembersService } from './members.service';
import { UpdateMemberRoleDto, type UpdateMemberRoleDtoType } from './members.dto';

@Controller('/members')
@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)
export class MembersController {
	constructor(@Inject(MembersService) private readonly membersService: MembersService) {}

	@RequirePermission('members:read')
	@Get()
	async list(c: Context) {
		return this.membersService.listMembers(c);
	}

	@RequirePermission('members:update_role')
	@ZodValidate(UpdateMemberRoleDto)
	@Patch('/:id/role')
	async updateRole(c: Context) {
		return this.membersService.updateMemberRole(
			c,
			c.req.param('id')!,
			c.get('validatedData') as UpdateMemberRoleDtoType
		);
	}

	@RequirePermission('members:remove')
	@Delete('/:id')
	async remove(c: Context) {
		return this.membersService.removeMember(c, c.req.param('id')!);
	}
}
