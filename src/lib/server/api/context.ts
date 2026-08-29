import type { Context } from 'hono';

declare module '@wilt/core' {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type
	interface WiltBindings extends CloudflareBindings {}
}

/**
 * Retired school enum. Authorization is now org-scoped RBAC (permission slugs on
 * the active organization membership), not a global user role. This alias stays
 * as a bare `string` only so the legacy `RolesGuard` / `@Roles(...)` infra keeps
 * compiling until every product API is moved onto `PermissionsGuard` (rbac slice).
 */
export type UserRole = string;

export interface AuthenticatedUser {
	id: string;
	role?: UserRole;
	email?: string | null;
	name?: string;
	image?: string | null;
	emailVerified?: boolean;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	[key: string]: any;
}

export interface AuthenticatedSession {
	id: string;
	token: string;
	userId: string;
	expiresAt: Date | string;
	/** Set by the better-auth organization plugin: the tenant this session acts on. */
	activeOrganizationId?: string | null;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	[key: string]: any;
}

/** The caller's membership row in the active organization (set by `OrgGuard`). */
export interface ActiveMembership {
	id: string;
	organizationId: string;
	userId: string;
	role: string;
	roleId: string | null;
}

/** Resolved authorization for a role (cached per request by `PermissionsGuard`). */
export interface RoleAuthorization {
	roleId: string;
	isOwner: boolean;
	slugs: Set<string>;
}

export interface AuthVariables {
	user?: AuthenticatedUser;
	session?: AuthenticatedSession;
	token?: string;
	validatedData: unknown;
	validatedQuery: unknown;
	// Org-scoped RBAC request context.
	membership?: ActiveMembership;
	activeOrganizationId?: string;
	roleAuth?: RoleAuthorization;
	permissionSlugs?: Set<string>;
}

export type Ctx = Context<{
	Bindings: CloudflareBindings;
	Variables: AuthVariables;
}>;
