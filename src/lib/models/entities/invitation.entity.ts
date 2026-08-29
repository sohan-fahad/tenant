export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked' | 'rejected';

export type InvitationEntity = {
	id: string;
	email: string;
	role: { id: string | null; name: string | null };
	status: InvitationStatus;
	createdAt: string;
	expiresAt: string;
	invitedBy: string | null;
};
