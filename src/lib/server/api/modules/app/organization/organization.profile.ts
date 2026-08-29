/**
 * Organization **profile** — the richer, optional details that go beyond name +
 * slug (industry, size, website, description). They are stored serialized in the
 * `organizations.metadata` text column (the better-auth plugin owns that column
 * shape as opaque JSON), so this module is the single place that knows the JSON
 * layout. Pure + dependency-free so it can be unit tested without a database.
 */

export const ORG_SIZE_OPTIONS = [
	'1-10',
	'11-50',
	'51-200',
	'201-500',
	'501-1000',
	'1000+'
] as const;
export type OrgSize = (typeof ORG_SIZE_OPTIONS)[number];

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
export type OrgIndustry = (typeof ORG_INDUSTRY_OPTIONS)[number];

export interface OrgProfile {
	industry?: string;
	size?: string;
	website?: string;
	description?: string;
}

const PROFILE_KEYS = ['industry', 'size', 'website', 'description'] as const;

/** Safely read the stored metadata JSON back into an `OrgProfile` (never throws). */
export function parseOrgProfile(metadata: string | null | undefined): OrgProfile {
	if (!metadata) return {};
	try {
		const raw = JSON.parse(metadata) as Record<string, unknown>;
		const out: OrgProfile = {};
		for (const key of PROFILE_KEYS) {
			const value = raw[key];
			if (typeof value === 'string' && value.trim()) out[key] = value.trim();
		}
		return out;
	} catch {
		return {};
	}
}

/** Serialize a profile to metadata JSON, dropping empty fields; `null` when empty. */
export function serializeOrgProfile(profile: OrgProfile): string | null {
	const clean: OrgProfile = {};
	for (const key of PROFILE_KEYS) {
		const value = profile[key];
		if (typeof value === 'string' && value.trim()) clean[key] = value.trim();
	}
	return Object.keys(clean).length ? JSON.stringify(clean) : null;
}

/**
 * Apply a partial profile patch onto the existing metadata. A key set to `''`
 * clears that field; a key left `undefined` is untouched (so a PATCH that omits
 * `website` keeps the stored one instead of wiping it).
 */
export function mergeOrgProfile(
	existing: string | null | undefined,
	patch: OrgProfile
): string | null {
	const base = parseOrgProfile(existing);
	for (const key of PROFILE_KEYS) {
		if (patch[key] !== undefined) base[key] = patch[key];
	}
	return serializeOrgProfile(base);
}
