import { SetMetadata } from '@wilt/core';
import type { UserRole } from '@app/context';

export const ROLES_METADATA_KEY = 'roles';

/**
 * Method/class decorator used together with `@UseGuards(RolesGuard)`.
 * Replaces the old `requireOfficeAdmin(event)` / `requireRole(...)` helpers from
 * `src/lib/server/auth/guards.ts`.
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_METADATA_KEY, roles);
