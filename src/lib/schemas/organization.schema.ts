import { z } from 'zod/v4';

// Client mirror of the organization create/update DTOs
// (`server/api/modules/app/organization/organization.dto.ts`). The server is the
// source of truth; these give the forms instant field-level feedback. Profile
// fields are kept as free-form strings so they bind cleanly to the shared
// `OrgProfileFields` / `LogoUploader` components — the server re-validates the
// `size` enum on submit.

const slugField = z
	.string()
	.min(3, 'Use at least 3 lowercase letters, numbers and hyphens')
	.max(48, 'Slug is too long')
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens');

export const createOrgSchema = z.object({
	name: z.string().min(1, 'Name is required').max(100),
	// Optional: an empty slug lets the server derive one from the name.
	slug: z.union([z.literal(''), slugField]).default('')
});
export type CreateOrgSchema = z.infer<typeof createOrgSchema>;

export const orgGeneralSchema = z.object({
	name: z.string().min(1, 'Name is required').max(100),
	slug: slugField,
	logo: z.string().nullable().default(null),
	industry: z.string().max(60).default(''),
	size: z.string().default(''),
	website: z.string().max(200).default(''),
	description: z.string().max(500).default('')
});
export type OrgGeneralSchema = z.infer<typeof orgGeneralSchema>;
