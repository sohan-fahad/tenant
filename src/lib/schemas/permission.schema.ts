import { z } from 'zod/v4';

// Client mirror of `CreatePermissionDto`
// (`server/api/modules/app/permissions/permissions.dto.ts`).
export const createPermissionSchema = z.object({
	slug: z
		.string()
		.regex(/^[a-z0-9_]+:[a-z0-9_]+$/, 'Slug must be in the form resource:action (lowercase)'),
	name: z.string().min(1, 'Name is required').max(80),
	description: z.string().max(300).optional()
});
export type CreatePermissionSchema = z.infer<typeof createPermissionSchema>;
