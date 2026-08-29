import { SetMetadata } from '@wilt/core';

export const REQUIRE_PERMISSION_METADATA_KEY = 'require_permission';

/**
 * Method/class decorator used with `@UseGuards(AuthGuard, OrgGuard, PermissionsGuard)`.
 * `@RequirePermission('a', 'b')` means the caller's role in the active organization
 * must include **all** listed permission slugs.
 */
export const RequirePermission = (...slugs: string[]) =>
	SetMetadata(REQUIRE_PERMISSION_METADATA_KEY, slugs);
