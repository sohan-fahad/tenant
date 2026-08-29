import type { IApiBaseResponse } from '$lib/models/response';
import type { InvitationEntity } from '$lib/models/entities';
import { HttpClient } from '../htttp.service';

export class InvitationsApiService {
	static async list() {
		const res = await HttpClient.get<IApiBaseResponse<InvitationEntity[]>>('/invitations');
		return res.data;
	}

	static async create(payload: { email: string; roleId: string }) {
		const res = await HttpClient.post<IApiBaseResponse<InvitationEntity>>('/invitations', {
			body: JSON.stringify(payload)
		});
		return res.data;
	}

	static async resend(id: string) {
		const res = await HttpClient.post<IApiBaseResponse<{ id: string }>>(
			`/invitations/${id}/resend`,
			{ body: JSON.stringify({}) }
		);
		return res.data;
	}

	static async revoke(id: string) {
		const res = await HttpClient.post<IApiBaseResponse<{ id: string }>>(
			`/invitations/${id}/revoke`,
			{ body: JSON.stringify({}) }
		);
		return res.data;
	}

	static async accept(token: string) {
		const res = await HttpClient.post<IApiBaseResponse<{ organizationId: string }>>(
			'/invitations/accept',
			{ body: JSON.stringify({ token }) }
		);
		return res.data;
	}
}
