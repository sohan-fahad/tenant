import { z } from 'zod';
import { ORG_SIZE_OPTIONS } from './organization.profile';

const slugField = z
	.string()
	.min(3, 'Slug must be at least 3 characters')
	.max(48, 'Slug is too long')
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens');

// Optional profile fields, shared by create + update. Empty strings are allowed
// so an update can *clear* a field; the service treats '' as "remove".
const profileFields = {
	logo: z.string().url('Logo must be a valid URL').max(512).or(z.literal('')).optional(),
	industry: z.string().max(60).optional(),
	size: z.enum(ORG_SIZE_OPTIONS).or(z.literal('')).optional(),
	website: z.string().max(200).optional(),
	description: z.string().max(500).optional()
};

// ── Create ───────────────────────────────────────────────────────────────────

export const CreateOrganizationDto = z.object({
	name: z.string().min(1, 'Name is required').max(100),
	slug: slugField.optional(),
	...profileFields
});

export type CreateOrganizationDtoType = z.infer<typeof CreateOrganizationDto>;

// ── Update (active org) ──────────────────────────────────────────────────────

export const UpdateOrganizationDto = z
	.object({
		name: z.string().min(1, 'Name is required').max(100).optional(),
		slug: slugField.optional(),
		...profileFields
	})
	.refine((v) => Object.values(v).some((field) => field !== undefined), {
		message: 'Nothing to update'
	});

export type UpdateOrganizationDtoType = z.infer<typeof UpdateOrganizationDto>;

// ── Slug availability check ──────────────────────────────────────────────────

export const CheckSlugDto = z.object({ slug: slugField });
export type CheckSlugDtoType = z.infer<typeof CheckSlugDto>;

// ── Transfer ownership ───────────────────────────────────────────────────────

export const TransferOwnershipDto = z.object({
	memberId: z.string().min(1, 'A target member is required')
});
export type TransferOwnershipDtoType = z.infer<typeof TransferOwnershipDto>;
