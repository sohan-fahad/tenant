import { Injectable, type CanActivate, type ExecutionContext } from '@wilt/core';
import { UnauthorizedException } from '@app/common/exceptions/app-exceptions';
import type { Ctx } from '@app/context';

/** Applied with `@UseGuards(AuthGuard)` on a controller class or handler. */
@Injectable()
export class AuthGuard implements CanActivate {
	canActivate(context: ExecutionContext): boolean {
		const c = context.switchToHttp().getRequest<Ctx>();
		const user = c.get('user');
		if (!user) {
			throw new UnauthorizedException('Unauthorized access');
		}
		return true;
	}
}
