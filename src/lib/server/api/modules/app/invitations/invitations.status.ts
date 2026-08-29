import type { InvitationStatus } from '../../../database/schemas/organization.schema';

/**
 * Derive the invitation's effective status. `expired` is not stored — a pending
 * invitation past its `expiresAt` is reported as expired. Pure so it can be unit
 * tested and reused by the UI mapping.
 */
export function computeInvitationStatus(
	stored: InvitationStatus,
	expiresAt: Date,
	now: Date = new Date()
): InvitationStatus {
	if (stored === 'pending' && expiresAt.getTime() < now.getTime()) {
		return 'expired';
	}
	return stored;
}

/** A pending, unexpired invitation is the only one that can be accepted/resent/revoked. */
export function isPendingActive(
	stored: InvitationStatus,
	expiresAt: Date,
	now: Date = new Date()
): boolean {
	return stored === 'pending' && expiresAt.getTime() >= now.getTime();
}
