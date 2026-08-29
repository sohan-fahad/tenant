import type { IApiBaseResponse } from '$lib/models/response';
import type { MemberEntity } from '$lib/models/entities';
import { HttpClient } from '../htttp.service';

export class MembersApiService {
	static async list() {
		const res = await HttpClient.get<IApiBaseResponse<MemberEntity[]>>('/members');
		return res.data;
	}

	static async updateRole(memberId: string, roleId: string) {
		const res = await HttpClient.patch<IApiBaseResponse<{ id: string; roleId: string }>>(
			`/members/${memberId}/role`,
			{ body: JSON.stringify({ roleId }) }
		);
		return res.data;
	}

	static async remove(memberId: string) {
		const res = await HttpClient.delete<IApiBaseResponse<{ id: string }>>(`/members/${memberId}`);
		return res.data;
	}
}
