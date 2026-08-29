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
	RequirePermission,
	UseGuards,
	ZodValidate
} from '@app/common';
import { PermissionsService } from './permissions.service';
import {
	CreatePermissionDto,
	type CreatePermissionDtoType,
	UpdatePermissionDto,
	type UpdatePermissionDtoType
} from './permissions.dto';

@Controller('/permissions')
@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)
export class PermissionsController {
	constructor(
		@Inject(PermissionsService) private readonly permissionsService: PermissionsService
	) {}

	@RequirePermission('permissions:read')
	@Get()
	async list(c: Context) {
		return this.permissionsService.listPermissions(c);
	}

	@RequirePermission('permissions:create')
	@ZodValidate(CreatePermissionDto)
	@Post()
	async create(c: Context) {
		return this.permissionsService.createPermission(
			c,
			c.get('validatedData') as CreatePermissionDtoType
		);
	}

	@RequirePermission('permissions:update')
	@ZodValidate(UpdatePermissionDto)
	@Patch('/:id')
	async update(c: Context) {
		return this.permissionsService.updatePermission(
			c,
			c.req.param('id')!,
			c.get('validatedData') as UpdatePermissionDtoType
		);
	}

	@RequirePermission('permissions:delete')
	@Delete('/:id')
	async remove(c: Context) {
		return this.permissionsService.deletePermission(c, c.req.param('id')!);
	}
}
