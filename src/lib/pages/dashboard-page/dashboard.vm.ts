import { BehaviorSubject, catchError, from, of, switchMap, tap } from 'rxjs';
import { OrganizationApiService } from '$lib/services/apis';
import type { CurrentOrganizationEntity } from '$lib/models/entities';

export type DashboardState = {
	current: CurrentOrganizationEntity | null;
};

const EMPTY: DashboardState = { current: null };

/**
 * Singleton ViewModel for the workspace overview. The active organization's
 * identity comes from the route (`/[slug]`); this only loads the richer detail
 * the header can't carry — member / invite counts, profile, the caller's
 * permissions. RxJS stays here; the page subscribes and dispatches `refresh()`.
 */
class _DashboardVM {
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
					this.error$.next(e.message ?? 'Failed to load workspace');
					return of(EMPTY);
				})
			)
		),
		tap(() => this.isLoading$.next(false))
	);

	private async load(): Promise<DashboardState> {
		const currentRes = await OrganizationApiService.current();
		return { current: currentRes.success ? currentRes.data : null };
	}

	refresh() {
		this.refresh$.next();
	}
}

export const DashboardVM = new _DashboardVM();
