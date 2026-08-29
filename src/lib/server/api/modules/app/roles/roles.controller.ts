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
	Post,
	Put,
	RequirePermission,
	UseGuards,
	ZodValidate
} from '@app/common';
import { RolesService } from './roles.service';
import {
	AssignPermissionsDto,
	type AssignPermissionsDtoType,
	CreateRoleDto,
	type CreateRoleDtoType,
	UpdateRoleDto,
	type UpdateRoleDtoType
} from './roles.dto';

@Controller('/roles')
@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)
export class RolesController {
	constructor(@Inject(RolesService) private readonly rolesService: RolesService) {}

	@RequirePermission('roles:read')
	@Get()
	async list(c: Context) {
		return this.rolesService.listRoles(c);
	}

	@RequirePermission('roles:read')
	@Get('/:id')
	async getOne(c: Context) {
		return this.rolesService.getRole(c, c.req.param('id')!);
	}

	@RequirePermission('roles:create')
	@ZodValidate(CreateRoleDto)
	@Post()
	async create(c: Context) {
		return this.rolesService.createRole(c, c.get('validatedData') as CreateRoleDtoType);
	}

	@RequirePermission('roles:update')
	@ZodValidate(UpdateRoleDto)
	@Patch('/:id')
	async update(c: Context) {
		return this.rolesService.updateRole(
			c,
			c.req.param('id')!,
			c.get('validatedData') as UpdateRoleDtoType
		);
	}

	@RequirePermission('roles:delete')
	@Delete('/:id')
	async remove(c: Context) {
		return this.rolesService.deleteRole(c, c.req.param('id')!);
	}

	@RequirePermission('roles:assign_permissions')
	@ZodValidate(AssignPermissionsDto)
	@Put('/:id/permissions')
	async assign(c: Context) {
		return this.rolesService.assignPermissions(
			c,
			c.req.param('id')!,
			c.get('validatedData') as AssignPermissionsDtoType
		);
	}
}
