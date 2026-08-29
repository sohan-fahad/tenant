/** Optional richer profile stored on the organization (industry, size, …). */
export type OrgProfile = {
	industry?: string;
	size?: string;
	website?: string;
	description?: string;
};

export type OrganizationEntity = {
	id: string;
	name: string;
	slug: string;
	logo: string | null;
	profile: OrgProfile;
	createdAt: string;
};

/** A role summary as embedded in membership / member rows. */
export type RoleSummary = {
	id: string | null;
	name: string | null;
	isOwner: boolean;
};

/** One of the caller's memberships (from `GET /organizations`). */
export type MembershipSummaryEntity = {
	id: string;
	name: string;
	slug: string;
	logo: string | null;
	role: RoleSummary;
	isActive: boolean;
};

/** Response of `GET /organizations/current`. */
export type CurrentOrganizationEntity = {
	organization: OrganizationEntity | null;
	role: { id: string; name: string; isOwner: boolean } | null;
	permissions: string[];
	memberCount: number;
	pendingInvitationCount: number;
};
