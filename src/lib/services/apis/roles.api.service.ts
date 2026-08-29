import type { IApiBaseResponse } from '$lib/models/response';
import type { RoleEntity, RoleWithPermissionsEntity } from '$lib/models/entities';
import { HttpClient } from '../htttp.service';

export class RolesApiService {
	static async list() {
		const res = await HttpClient.get<IApiBaseResponse<RoleEntity[]>>('/roles');
		return res.data;
	}

	static async getOne(id: string) {
		const res = await HttpClient.get<IApiBaseResponse<RoleWithPermissionsEntity>>(`/roles/${id}`);
		return res.data;
	}

	static async create(payload: { name: string; description?: string }) {
		const res = await HttpClient.post<IApiBaseResponse<RoleEntity>>('/roles', {
			body: JSON.stringify(payload)
		});
		return res.data;
	}

	static async update(id: string, payload: { name?: string; description?: string | null }) {
		const res = await HttpClient.patch<IApiBaseResponse<RoleEntity>>(`/roles/${id}`, {
			body: JSON.stringify(payload)
		});
		return res.data;
	}

	static async remove(id: string) {
		const res = await HttpClient.delete<IApiBaseResponse<{ id: string }>>(`/roles/${id}`);
		return res.data;
	}

	static async assignPermissions(id: string, permissionIds: string[]) {
		const res = await HttpClient.put<IApiBaseResponse<{ id: string; permissionIds: string[] }>>(
			`/roles/${id}/permissions`,
			{ body: JSON.stringify({ permissionIds }) }
		);
		return res.data;
	}
}
