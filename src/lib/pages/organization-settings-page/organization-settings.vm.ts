import { BehaviorSubject, catchError, from, of, switchMap, tap } from 'rxjs';
import { MembersApiService, OrganizationApiService } from '$lib/services/apis';
import type { CurrentOrganizationEntity, MemberEntity } from '$lib/models/entities';

export type OrgSettingsState = {
	current: CurrentOrganizationEntity | null;
	members: MemberEntity[];
};

const EMPTY: OrgSettingsState = { current: null, members: [] };

/**
 * Organization settings ViewModel. Loads the active org (with the caller's role +
 * permission slugs) and the member roster (for the ownership-transfer picker).
 * The member list tolerates a 403 for callers without `members:read`.
 */
class _OrgSettingsVM {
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
					this.error$.next(e.message ?? 'Failed to load settings');
					return of(EMPTY);
				})
			)
		),
		tap(() => this.isLoading$.next(false))
	);

	private async load(): Promise<OrgSettingsState> {
		const [currentRes, membersRes] = await Promise.all([
			OrganizationApiService.current(),
			MembersApiService.list().catch(() => null)
		]);
		return {
			current: currentRes.success ? currentRes.data : null,
			members: membersRes?.success ? membersRes.data : []
		};
	}

	refresh() {
		this.refresh$.next();
	}
}

export const OrgSettingsVM = new _OrgSettingsVM();
