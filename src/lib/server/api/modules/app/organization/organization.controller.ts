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
	QueryValidate,
	RequirePermission,
	UseGuards,
	ZodValidate
} from '@app/common';
import { OrganizationService } from './organization.service';
import {
	CheckSlugDto,
	type CheckSlugDtoType,
	CreateOrganizationDto,
	type CreateOrganizationDtoType,
	TransferOwnershipDto,
	type TransferOwnershipDtoType,
	UpdateOrganizationDto,
	type UpdateOrganizationDtoType
} from './organization.dto';

@Controller('/organizations')
@UseGuards(AuthGuard)
export class OrganizationController {
	constructor(
		@Inject(OrganizationService) private readonly organizationService: OrganizationService
	) {}

	@ZodValidate(CreateOrganizationDto)
	@Post()
	async create(c: Context) {
		return this.organizationService.createOrganization(
			c,
			c.get('validatedData') as CreateOrganizationDtoType
		);
	}

	@Get()
	async list(c: Context) {
		return this.organizationService.listMyOrganizations(c);
	}

	@Get('/current')
	async current(c: Context) {
		return this.organizationService.currentOrganization(c);
	}

	@QueryValidate(CheckSlugDto)
	@Get('/check-slug')
	async checkSlug(c: Context) {
		return this.organizationService.checkSlug(c, c.get('validatedQuery') as CheckSlugDtoType);
	}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('org:update')
	@ZodValidate(UpdateOrganizationDto)
	@Patch('/current')
	async update(c: Context) {
		return this.organizationService.updateCurrentOrganization(
			c,
			c.get('validatedData') as UpdateOrganizationDtoType
		);
	}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('org:delete')
	@Delete('/current')
	async remove(c: Context) {
		return this.organizationService.deleteOrganization(c);
	}

	@UseGuards(OrgGuard, PermissionsGuard)
	@RequirePermission('org:transfer_ownership')
	@ZodValidate(TransferOwnershipDto)
	@Post('/transfer-ownership')
	async transferOwnership(c: Context) {
		return this.organizationService.transferOwnership(
			c,
			c.get('validatedData') as TransferOwnershipDtoType
		);
	}

	@UseGuards(OrgGuard)
	@Post('/leave')
	async leave(c: Context) {
		return this.organizationService.leaveOrganization(c);
	}

	@Post('/:id/activate')
	async activate(c: Context) {
		return this.organizationService.activateOrganization(c, c.req.param('id')!);
	}
}
