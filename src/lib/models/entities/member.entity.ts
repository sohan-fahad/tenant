import type { RoleSummary } from './organization.entity';

export type MemberEntity = {
	id: string;
	userId: string;
	user: { id: string; name: string; email: string; image: string | null } | null;
	role: RoleSummary;
	joinedAt: string;
};
