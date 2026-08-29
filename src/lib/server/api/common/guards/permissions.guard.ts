import { Inject, Injectable, Reflector, type CanActivate, type ExecutionContext } from '@wilt/core';
import { ForbiddenException } from '@app/common/exceptions/app-exceptions';
import type { Ctx } from '@app/context';
import { createDatabase } from '../../database/connection';
import { getRoleAuthorization, missingPermissions } from '../authorization/authorization';
import { REQUIRE_PERMISSION_METADATA_KEY } from './require-permission.decorator';

/**
 * Checks that the caller's role in the active organization includes every slug
 * listed by `@RequirePermission(...)`. Must run after `OrgGuard`, which sets the
 * membership. An Owner role short-circuits to allowed. The resolved role
 * authorization + permission slug set are cached on the request context so a
 * handler / service can reuse them without another query.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
	constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const required = this.reflector.getAllAndOverride<string[]>(REQUIRE_PERMISSION_METADATA_KEY, [
			context.getHandler(),
			context.getClass()
		]);
		if (!required || required.length === 0) return true;

		const c = context.switchToHttp().getRequest<Ctx>();
		const membership = c.get('membership');
		if (!membership?.roleId) {
			throw new ForbiddenException('Your membership has no role assigned');
		}

		let auth = c.get('roleAuth');
		if (!auth || auth.roleId !== membership.roleId) {
			const db = createDatabase(c.env.DB);
			const resolved = await getRoleAuthorization(db, membership.roleId);
			if (!resolved) throw new ForbiddenException('Your role could not be resolved');
			auth = resolved;
			c.set('roleAuth', auth);
			c.set('permissionSlugs', auth.slugs);
		}

		const missing = missingPermissions(auth, required);
		if (missing.length > 0) {
			throw new ForbiddenException(`Missing permission: ${missing.join(', ')}`);
		}
		return true;
	}
}
