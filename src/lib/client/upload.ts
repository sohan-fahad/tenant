import type { IApiBaseResponse } from '$lib/models/response';

/**
 * POSTs to the Hono `/api/upload` controller and unwraps the standard
 * `{ success, data, ... }` envelope down to the `{ url, key }` callers expect.
 */
export async function uploadFile(
	file: File,
	folder: string
): Promise<{ url: string; key: string }> {
	const body = new FormData();
	body.append('file', file);
	body.append('folder', folder);

	const res = await fetch('/api/upload', { method: 'POST', body });
	const payload = (await res.json().catch(() => null)) as
		IApiBaseResponse<{ url: string; key: string }> | { message?: string } | null;

	if (!res.ok) {
		throw new Error((payload as { message?: string })?.message ?? `Upload failed (${res.status})`);
	}

	return (payload as IApiBaseResponse<{ url: string; key: string }>).data;
}
