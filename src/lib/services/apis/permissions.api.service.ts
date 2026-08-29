import type { IApiBaseResponse } from '$lib/models/response';
import type { PermissionEntity } from '$lib/models/entities';
import { HttpClient } from '../htttp.service';

export class PermissionsApiService {
	static async list() {
		const res = await HttpClient.get<IApiBaseResponse<PermissionEntity[]>>('/permissions');
		return res.data;
	}

	static async create(payload: { slug: string; name: string; description?: string }) {
		const res = await HttpClient.post<IApiBaseResponse<PermissionEntity>>('/permissions', {
			body: JSON.stringify(payload)
		});
		return res.data;
	}

	static async update(id: string, payload: { name?: string; description?: string | null }) {
		const res = await HttpClient.patch<IApiBaseResponse<PermissionEntity>>(`/permissions/${id}`, {
			body: JSON.stringify(payload)
		});
		return res.data;
	}

	static async remove(id: string) {
		const res = await HttpClient.delete<IApiBaseResponse<{ id: string }>>(`/permissions/${id}`);
		return res.data;
	}
}
