/**
 * Client-side mirror of the organization profile option lists. The server's
 * source of truth is `server/api/modules/app/organization/organization.profile.ts`
 * (which the create/update DTOs validate against) — keep these two in sync. They
 * are duplicated because SvelteKit forbids importing `$lib/server/**` into the
 * browser bundle.
 */
export const ORG_SIZE_OPTIONS = [
	'1-10',
	'11-50',
	'51-200',
	'201-500',
	'501-1000',
	'1000+'
] as const;

export const ORG_INDUSTRY_OPTIONS = [
	'Software & Technology',
	'E-commerce & Retail',
	'Finance & Insurance',
	'Healthcare',
	'Education',
	'Marketing & Media',
	'Manufacturing',
	'Professional Services',
	'Non-profit',
	'Other'
] as const;
