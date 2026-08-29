import { z } from 'zod';

export const CreatePermissionDto = z.object({
	slug: z
		.string()
		.regex(/^[a-z0-9_]+:[a-z0-9_]+$/, 'Slug must be in the form resource:action (lowercase)'),
	name: z.string().min(1, 'Name is required').max(80),
	description: z.string().max(300).optional()
});
export type CreatePermissionDtoType = z.infer<typeof CreatePermissionDto>;

export const UpdatePermissionDto = z
	.object({
		name: z.string().min(1, 'Name is required').max(80).optional(),
		description: z.string().max(300).nullish()
	})
	.refine((v) => v.name !== undefined || v.description !== undefined, {
		message: 'Nothing to update'
	});
export type UpdatePermissionDtoType = z.infer<typeof UpdatePermissionDto>;
