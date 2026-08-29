import { z } from 'zod';

export const UpdateMemberRoleDto = z.object({
	roleId: z.string().min(1, 'roleId is required')
});

export type UpdateMemberRoleDtoType = z.infer<typeof UpdateMemberRoleDto>;
