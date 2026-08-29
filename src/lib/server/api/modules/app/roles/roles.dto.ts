import { z } from 'zod';

export const CreateRoleDto = z.object({
	name: z.string().min(1, 'Name is required').max(60),
	description: z.string().max(300).optional()
});
export type CreateRoleDtoType = z.infer<typeof CreateRoleDto>;

export const UpdateRoleDto = z
	.object({
		name: z.string().min(1, 'Name is required').max(60).optional(),
		description: z.string().max(300).nullish()
	})
	.refine((v) => v.name !== undefined || v.description !== undefined, {
		message: 'Nothing to update'
	});
export type UpdateRoleDtoType = z.infer<typeof UpdateRoleDto>;

export const AssignPermissionsDto = z.object({
	permissionIds: z.array(z.string().min(1)).default([])
});
export type AssignPermissionsDtoType = z.infer<typeof AssignPermissionsDto>;
