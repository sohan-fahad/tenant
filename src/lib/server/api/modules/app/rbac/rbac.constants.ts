/**
 * The system permission catalog and the default role → permission map that is
 * cloned onto every new organization. These slugs ARE what the API guards check
 * (`@RequirePermission('members:invite')`). Adding a future feature means adding
 * a system permission here (seeded) and a `@RequirePermission` on its controller.
 */

export interface SystemPermission {
	slug: string;
	name: string;
	description: string;
}

export const SYSTEM_PERMISSIONS: SystemPermission[] = [
	{ slug: 'dashboard:read', name: 'View dashboard', description: 'Enter the dashboard' },
	{ slug: 'org:read', name: 'View organization', description: 'View organization profile' },
	{
		slug: 'org:update',
		name: 'Update organization',
		description: 'Edit the organization name, slug, logo and profile'
	},
	{
		slug: 'org:delete',
		name: 'Delete organization',
		description: 'Permanently delete the organization (owner only)'
	},
	{
		slug: 'org:transfer_ownership',
		name: 'Transfer ownership',
		description: 'Hand ownership to another member (owner only)'
	},
	{ slug: 'members:read', name: 'List members', description: 'View organization members' },
	{ slug: 'members:invite', name: 'Invite members', description: 'Invite people to the org' },
	{ slug: 'members:remove', name: 'Remove members', description: 'Remove a member' },
	{
		slug: 'members:update_role',
		name: 'Change member role',
		description: "Change a member's role"
	},
	{ slug: 'invitations:read', name: 'List invitations', description: 'View invitations' },
	{
		slug: 'invitations:revoke',
		name: 'Revoke invitations',
		description: 'Resend or revoke invitations'
	},
	{ slug: 'roles:read', name: 'List roles', description: 'View roles' },
	{ slug: 'roles:create', name: 'Create role', description: 'Create a custom role' },
	{ slug: 'roles:update', name: 'Update role', description: 'Rename / edit a custom role' },
	{ slug: 'roles:delete', name: 'Delete role', description: 'Delete a custom role' },
	{
		slug: 'roles:assign_permissions',
		name: 'Assign permissions',
		description: 'Attach / detach permissions on a role'
	},
	{
		slug: 'permissions:read',
		name: 'List permissions',
		description: 'View the permission catalog'
	},
	{
		slug: 'permissions:create',
		name: 'Create permission',
		description: 'Create a custom org permission'
	},
	{
		slug: 'permissions:update',
		name: 'Update permission',
		description: 'Edit a custom permission'
	},
	{
		slug: 'permissions:delete',
		name: 'Delete permission',
		description: 'Delete a custom permission'
	}
];

export const SYSTEM_PERMISSION_SLUGS: string[] = SYSTEM_PERMISSIONS.map((p) => p.slug);

/** Baseline permissions granted to the seeded **Member** role. */
export const MEMBER_PERMISSION_SLUGS: string[] = ['dashboard:read', 'org:read', 'members:read'];

export interface SystemRoleSeed {
	name: string;
	description: string;
	isOwner: boolean;
	/** `'all'` = every system permission slug; otherwise the explicit subset. */
	permissions: 'all' | string[];
}

/**
 * Seeded per organization. Owner and Admin both receive every system permission
 * in v1; the difference is enforced by service rules (only one Owner membership,
 * Owner cannot be stripped or removed, Admin cannot assign/remove Owner).
 */
export const SYSTEM_ROLES: SystemRoleSeed[] = [
	{
		name: 'Owner',
		description: 'Full control of the organization. Cannot be removed or stripped.',
		isOwner: true,
		permissions: 'all'
	},
	{
		name: 'Admin',
		description: 'Manage members, invitations, roles and permissions.',
		isOwner: false,
		permissions: 'all'
	},
	{
		name: 'Member',
		description: 'Baseline access: dashboard, org and members read.',
		isOwner: false,
		permissions: MEMBER_PERMISSION_SLUGS
	}
];

/** System-role names, used to protect them from edit/delete. */
export const SYSTEM_ROLE_NAMES: string[] = SYSTEM_ROLES.map((r) => r.name);

/** Resolve a role seed's permission slug set (`'all'` expands to the full catalog). */
export function resolveRolePermissionSlugs(seed: SystemRoleSeed): string[] {
	return seed.permissions === 'all' ? SYSTEM_PERMISSION_SLUGS : seed.permissions;
}
