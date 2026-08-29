import { Injectable, type CanActivate, type ExecutionContext } from '@wilt/core';
import { ForbiddenException, UnauthorizedException } from '@app/common/exceptions/app-exceptions';
import type { Ctx } from '@app/context';
import { createDatabase } from '../../database/connection';
import { getActiveMembership } from '../authorization/authorization';

/**
 * Ensures the request is scoped to an organization the caller actually belongs
 * to. Runs after `AuthGuard`. On success it stashes the caller's membership and
 * the active org id on the request context for downstream guards / services
 * (`c.get('membership')`, `c.get('activeOrganizationId')`).
 */
@Injectable()
export class OrgGuard implements CanActivate {
	async canActivate(context: ExecutionContext): Promise<boolean> {
		const c = context.switchToHttp().getRequest<Ctx>();
		const user = c.get('user');
		if (!user) throw new UnauthorizedException('Unauthorized access');

		const organizationId = c.get('session')?.activeOrganizationId;
		if (!organizationId) {
			throw new ForbiddenException(
				'No active organization. Create or select an organization first.'
			);
		}

		const db = createDatabase(c.env.DB);
		const membership = await getActiveMembership(db, user.id, organizationId);
		if (!membership) {
			throw new ForbiddenException('You are not a member of the active organization');
		}

		c.set('membership', membership);
		c.set('activeOrganizationId', organizationId);
		return true;
	}
}
