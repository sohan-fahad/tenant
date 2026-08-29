import { redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { ROUTES } from '$lib/constants';
import { createDatabase } from '$lib/server/api/database/connection';
import { members, organizations } from '$lib/server/api/database/schemas/organization.schema';
import type { LayoutServerLoad } from './$types';

/**
 * Resolve the `[slug]` segment to a real workspace the caller belongs to. The
 * parent `(app)` layout already guaranteed an authenticated, verified user.
 *
 * - Unknown slug, or a workspace the user is not a member of → send them back to
 *   `/organization`, which either lands them on a workspace they do have or the
 *   create-organization flow.
 * - `needsActivation` tells the shell that the session's active organization is
 *   not yet this one; the client switches it (Better Auth caches the active org
 *   in a short-lived cookie, so a direct DB write would lag) before the page's
 *   data loads.
 */
export const load: LayoutServerLoad = async (event) => {
	const user = event.locals.user;
	const env = event.platform?.env;
	if (!user || !env?.DB) redirect(302, ROUTES.APP.ORGANIZATION);

	const db = createDatabase(env.DB);

	const org = await db.query.organizations.findFirst({
		where: eq(organizations.slug, event.params.slug)
	});
	if (!org) redirect(302, ROUTES.APP.ORGANIZATION);

	const membership = await db.query.members.findFirst({
		where: and(eq(members.userId, user.id), eq(members.organizationId, org.id)),
		with: { roleRef: { columns: { id: true, name: true, isOwner: true } } }
	});
	if (!membership) redirect(302, ROUTES.APP.ORGANIZATION);

	const activeOrganizationId =
		(event.locals.session as { activeOrganizationId?: string | null } | null)
			?.activeOrganizationId ?? null;

	return {
		org: {
			id: org.id,
			name: org.name,
			slug: org.slug,
			logo: org.logo ?? null
		},
		role: membership.roleRef
			? {
					id: membership.roleRef.id,
					name: membership.roleRef.name,
					isOwner: membership.roleRef.isOwner
				}
			: { id: membership.roleId ?? null, name: membership.role, isOwner: false },
		needsActivation: activeOrganizationId !== org.id
	};
};
