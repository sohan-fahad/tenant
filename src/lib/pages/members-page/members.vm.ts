import { BehaviorSubject, catchError, from, of, switchMap, tap } from 'rxjs';
import {
	InvitationsApiService,
	MembersApiService,
	OrganizationApiService,
	RolesApiService
} from '$lib/services/apis';
import type { InvitationEntity, MemberEntity, RoleEntity } from '$lib/models/entities';

export type MembersState = {
	members: MemberEntity[];
	invitations: InvitationEntity[];
	roles: RoleEntity[];
	permissions: string[];
};

const EMPTY: MembersState = { members: [], invitations: [], roles: [], permissions: [] };

/**
 * Members page ViewModel. Loads members, invitations, roles and the caller's
 * permission slugs. Each source is fetched independently and tolerates a 403 (a
 * member with `members:read` but not `invitations:read` still sees the roster).
 */
class _MembersVM {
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
					this.error$.next(e.message ?? 'Failed to load members');
					return of(EMPTY);
				})
			)
		),
		tap(() => this.isLoading$.next(false))
	);

	private async load(): Promise<MembersState> {
		const [membersRes, invitationsRes, rolesRes, currentRes] = await Promise.all([
			MembersApiService.list().catch(() => null),
			InvitationsApiService.list().catch(() => null),
			RolesApiService.list().catch(() => null),
			OrganizationApiService.current().catch(() => null)
		]);

		return {
			members: membersRes?.success ? membersRes.data : [],
			invitations: invitationsRes?.success ? invitationsRes.data : [],
			roles: rolesRes?.success ? rolesRes.data : [],
			permissions: currentRes?.success ? currentRes.data.permissions : []
		};
	}

	refresh() {
		this.refresh$.next();
	}
}

export const MembersVM = new _MembersVM();
