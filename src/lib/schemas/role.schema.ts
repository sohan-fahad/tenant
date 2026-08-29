import { z } from 'zod/v4';

// Client mirror of `CreateRoleDto` (`server/api/modules/app/roles/roles.dto.ts`).
export const createRoleSchema = z.object({
	name: z.string().min(1, 'Name is required').max(60),
	description: z.string().max(300).optional()
});
export type CreateRoleSchema = z.infer<typeof createRoleSchema>;
