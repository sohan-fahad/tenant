import { Injectable, Inject, Reflector, type CanActivate, type ExecutionContext } from '@wilt/core';
import { ForbiddenException, UnauthorizedException } from '@app/common/exceptions/app-exceptions';
import type { Ctx, UserRole } from '@app/context';
import { ROLES_METADATA_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
	constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

	canActivate(context: ExecutionContext): boolean {
		const allowedRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_METADATA_KEY, [
			context.getHandler(),
			context.getClass()
		]);

		if (!allowedRoles || allowedRoles.length === 0) {
			return true;
		}

		const c = context.switchToHttp().getRequest<Ctx>();
		const user = c.get('user');
		if (!user) {
			throw new UnauthorizedException('Unauthorized access');
		}
		if (!user.role || !allowedRoles.includes(user.role)) {
			throw new ForbiddenException('Insufficient permissions');
		}
		return true;
	}
}
