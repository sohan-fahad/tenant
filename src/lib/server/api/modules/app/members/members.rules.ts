/**
 * Pure authorization rules for member management, extracted so they can be unit
 * tested without a database. Each returns `null` when the action is allowed, or a
 * `{ status, message }` describing why it is blocked (409 = conflict such as the
 * last-owner rule, 403 = forbidden such as an admin touching an owner).
 */

export interface RuleViolation {
	status: 403 | 409;
	message: string;
}

export function memberRemovalViolation(input: {
	targetIsOwner: boolean;
	ownerCount: number;
	actorIsOwner: boolean;
}): RuleViolation | null {
	const { targetIsOwner, ownerCount, actorIsOwner } = input;
	if (targetIsOwner && ownerCount <= 1) {
		return { status: 409, message: 'Cannot remove the last owner of the organization' };
	}
	if (targetIsOwner && !actorIsOwner) {
		return { status: 403, message: 'Only an owner can remove another owner' };
	}
	return null;
}

export function roleChangeViolation(input: {
	newRoleIsOwner: boolean;
	targetIsOwner: boolean;
	ownerCount: number;
	actorIsOwner: boolean;
}): RuleViolation | null {
	const { newRoleIsOwner, targetIsOwner, ownerCount, actorIsOwner } = input;
	if (newRoleIsOwner) {
		return { status: 403, message: 'The Owner role cannot be assigned' };
	}
	if (targetIsOwner && ownerCount <= 1) {
		return { status: 409, message: 'Cannot demote the last owner of the organization' };
	}
	if (targetIsOwner && !actorIsOwner) {
		return { status: 403, message: "Only an owner can change another owner's role" };
	}
	return null;
}
