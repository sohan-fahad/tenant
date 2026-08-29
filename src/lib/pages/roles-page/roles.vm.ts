import { BehaviorSubject, catchError, from, of, switchMap, tap } from 'rxjs';
import { OrganizationApiService, PermissionsApiService, RolesApiService } from '$lib/services/apis';
import type { PermissionEntity, RoleEntity } from '$lib/models/entities';

export type RolesState = {
	roles: RoleEntity[];
	permissions: PermissionEntity[];
	myPermissions: string[];
};

const EMPTY: RolesState = { roles: [], permissions: [], myPermissions: [] };

/**
 * Roles & permissions page ViewModel. Loads the org's roles, the visible
 * permission catalog (system + custom) and the caller's own permission slugs
 * (to gate the create / assign / delete actions). Per-role permission
 * assignments are fetched on demand by the page.
 */
class _RolesVM {
	isLoading$ = new BehaviorSubject(true);
	error$ = new BehaviorSubject<string | null>(null);
	private refresh$ = new BehaviorSubject<void>(undefined);

	state$ = this.refresh$.pipe(
		tap(() => {
			this.isLoading$.next(true);
			this.error$.next(null);
		}),
		switchMap(() =>
			from(this.load()).pipe(
				catchError((e: Error) => {
					this.error$.next(e.message ?? 'Failed to load roles');
					return of(EMPTY);
				})
			)
		),
		tap(() => this.isLoading$.next(false))
	);

	private async load(): Promise<RolesState> {
		const [rolesRes, permsRes, currentRes] = await Promise.all([
			RolesApiService.list().catch(() => null),
			PermissionsApiService.list().catch(() => null),
			OrganizationApiService.current().catch(() => null)
		]);
		return {
			roles: rolesRes?.success ? rolesRes.data : [],
			permissions: permsRes?.success ? permsRes.data : [],
			myPermissions: currentRes?.success ? currentRes.data.permissions : []
		};
	}

	refresh() {
		this.refresh$.next();
	}
}

export const RolesVM = new _RolesVM();
