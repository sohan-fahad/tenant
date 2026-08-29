export type PermissionEntity = {
	id: string;
	organizationId: string | null;
	slug: string;
	name: string;
	description: string | null;
	isSystem: boolean;
};
