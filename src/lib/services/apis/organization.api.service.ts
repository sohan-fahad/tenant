import type { IApiBaseResponse } from '$lib/models/response';
import type {
	CurrentOrganizationEntity,
	MembershipSummaryEntity,
	OrganizationEntity
} from '$lib/models/entities';
import { HttpClient } from '../htttp.service';

/** Profile fields accepted by create + update (empty string clears on update). */
export type OrganizationProfilePayload = {
	logo?: string;
	industry?: string;
	size?: string;
	website?: string;
	description?: string;
};

export type CreateOrganizationPayload = {
	name: string;
	slug?: string;
} & OrganizationProfilePayload;
export type UpdateOrganizationPayload = {
	name?: string;
	slug?: string;
} & OrganizationProfilePayload;

export class OrganizationApiService {
	static async listMine() {
		const res = await HttpClient.get<IApiBaseResponse<MembershipSummaryEntity[]>>('/organizations');
		return res.data;
	}

	static async current() {
		const res =
			await HttpClient.get<IApiBaseResponse<CurrentOrganizationEntity>>('/organizations/current');
		return res.data;
	}

	static async checkSlug(slug: string) {
		const res = await HttpClient.get<IApiBaseResponse<{ slug: string; available: boolean }>>(
			`/organizations/check-slug?slug=${encodeURIComponent(slug)}`
		);
		return res.data;
	}

	static async create(payload: CreateOrganizationPayload) {
		const res = await HttpClient.post<IApiBaseResponse<OrganizationEntity>>('/organizations', {
			body: JSON.stringify(payload)
		});
		return res.data;
	}

	static async update(payload: UpdateOrganizationPayload) {
		const res = await HttpClient.patch<IApiBaseResponse<OrganizationEntity>>(
			'/organizations/current',
			{ body: JSON.stringify(payload) }
		);
		return res.data;
	}

	static async activate(id: string) {
		const res = await HttpClient.post<IApiBaseResponse<{ organizationId: string }>>(
			`/organizations/${id}/activate`,
			{ body: JSON.stringify({}) }
		);
		return res.data;
	}

	static async transferOwnership(memberId: string) {
		const res = await HttpClient.post<IApiBaseResponse<{ newOwnerId: string }>>(
			'/organizations/transfer-ownership',
			{ body: JSON.stringify({ memberId }) }
		);
		return res.data;
	}

	static async leave() {
		const res = await HttpClient.post<IApiBaseResponse<{ organizationId: string }>>(
			'/organizations/leave',
			{ body: JSON.stringify({}) }
		);
		return res.data;
	}

	static async remove() {
		const res = await HttpClient.delete<IApiBaseResponse<{ id: string }>>('/organizations/current');
		return res.data;
	}
}
