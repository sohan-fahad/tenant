import { redirect } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import { ROUTES } from '$lib/constants';
import { createDatabase } from '$lib/server/api/database/connection';
import { members } from '$lib/server/api/database/schemas/organization.schema';
import type { PageServerLoad } from './$types';

/**
 * The `/organization` entry point. If the caller already belongs to a
 * workspace, bounce them into it (their active one, else the most recent) so
 * the URL becomes `/[slug]`. Only a user with no organizations at all falls
 * through to the create-your-first-organization flow.
 */
export const load: PageServerLoad = async (event) => {
	const user = event.locals.user;
	const env = event.platform?.env;
	if (!user || !env?.DB) return {};

	const db = createDatabase(env.DB);
	const rows = await db.query.members.findMany({
		where: eq(members.userId, user.id),
		with: { organization: { columns: { id: true, slug: true } } },
		orderBy: (m) => [desc(m.createdAt)]
	});

	const orgs = rows.map((r) => r.organization).filter((o): o is NonNullable<typeof o> => !!o);
	if (orgs.length > 0) {
		const activeId =
			(event.locals.session as { activeOrganizationId?: string | null } | null)
				?.activeOrganizationId ?? null;
		const target = orgs.find((o) => o.id === activeId) ?? orgs[0];
		redirect(302, ROUTES.APP.dashboard(target.slug));
	}

	return {};
};
