export type RoleEntity = {
	id: string;
	name: string;
	description: string | null;
	isSystem: boolean;
	isOwner: boolean;
	permissionCount: number;
	memberCount: number;
};

/** Role with the ids of the permissions currently assigned to it. */
export type RoleWithPermissionsEntity = RoleEntity & {
	permissionIds: string[];
};
