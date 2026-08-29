/**
 * Pure authorization rules for organization-level lifecycle actions (leave,
 * delete, transfer ownership), extracted so they can be unit tested without a
 * database. Each returns `null` when allowed, or a `{ status, message }` — 409 is
 * a conflict (e.g. last owner), 403 is forbidden (e.g. non-owner acting).
 */

export interface RuleViolation {
	status: 403 | 409;
	message: string;
}

/** The last remaining owner cannot leave — they must transfer ownership first. */
export function leaveOrganizationViolation(input: {
	actorIsOwner: boolean;
	ownerCount: number;
}): RuleViolation | null {
	if (input.actorIsOwner && input.ownerCount <= 1) {
		return {
			status: 409,
			message: 'Transfer ownership to another member before leaving — you are the last owner'
		};
	}
	return null;
}

/** Only an owner may delete the organization. */
export function deleteOrganizationViolation(input: {
	actorIsOwner: boolean;
}): RuleViolation | null {
	if (!input.actorIsOwner) {
		return { status: 403, message: 'Only an owner can delete the organization' };
	}
	return null;
}

/** Only an owner may hand ownership to a *different* member. */
export function transferOwnershipViolation(input: {
	actorIsOwner: boolean;
	targetIsActor: boolean;
}): RuleViolation | null {
	if (!input.actorIsOwner) {
		return { status: 403, message: 'Only an owner can transfer ownership' };
	}
	if (input.targetIsActor) {
		return { status: 409, message: 'You already own this organization' };
	}
	return null;
}
