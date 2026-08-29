import { catchError, Observable, of, switchMap } from 'rxjs';
import { fromFetch } from 'rxjs/fetch';
import { browser } from '$app/environment';
import type { IApiErrorResponse } from '$lib/models/response';
import { ENV } from '../../ENV';

/**
 * A non-2xx API response. Keeps the server's status/code/details so call sites
 * can branch on them — the routine and exam schedulers read `details.conflicts`
 * to list every overlap before re-submitting with `force: true`.
 */
export class HttpError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly code?: string,
		readonly details?: unknown
	) {
		super(message);
		this.name = 'HttpError';
	}
}

interface IConfig {
	method?: 'GET' | 'POST' | 'DELETE' | 'PUT' | 'PATCH';
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	body?: any;
	headers?: Record<string, string>;
}

interface IResponse<T> {
	data: T;
	status: number;
	headers: Headers;
}

/**
 * Single entry point for talking to the API. In the browser the base URL is the
 * same-origin `/api` mount; during SSR it falls back to ENV.API_BASE_URL.
 *
 * Two flavours per verb:
 *  - async `get/post/put/patch/delete` -> `Promise<IResponse<T>>`, for one-shot
 *    operations (form submits, deletes)
 *  - `request$<T>()` -> `Observable<T | Error>`, the entry point for ViewModel
 *    pipelines that need cancellation via `switchMap`
 *
 * File uploads pass a `FormData` body — never set `Content-Type` manually, the
 * browser has to add the multipart boundary itself.
 */
export class HttpClient {
	private static baseUrl = browser ? '/api' : ENV.API_BASE_URL;

	private static async execute<T>(path: string, options: RequestInit): Promise<IResponse<T>> {
		let response: Response;
		try {
			response = await fetch(`${HttpClient.baseUrl}${path}`, options);
		} catch (error) {
			// Transport-level failure only (offline, DNS, aborted) — an HTTP error
			// status is not an exception here, it is handled below.
			throw new Error(`Request to ${path} failed`, { cause: error });
		}

		const payload = (await response.json().catch(() => null)) as unknown;

		// A non-2xx response carries the API's error envelope, not `T`. Surfacing it
		// as a resolved value would make every caller treat a 400/409 as success, so
		// it is raised with the server's own message and the structured details the
		// API attached (routine/exam conflict lists rely on those).
		if (!response.ok) {
			const envelope = payload as IApiErrorResponse | null;
			throw new HttpError(
				envelope?.error?.message ?? envelope?.message ?? `Request failed (${response.status})`,
				response.status,
				envelope?.error?.code,
				envelope?.error?.details
			);
		}

		return { data: payload as T, status: response.status, headers: response.headers };
	}

	static async get<T>(path: string, config?: IConfig): Promise<IResponse<T>> {
		return this.execute<T>(path, {
			method: 'GET',
			credentials: 'include',
			headers: config?.headers
		});
	}

	static async post<T>(path: string, config: IConfig): Promise<IResponse<T>> {
		return this.execute<T>(path, {
			method: 'POST',
			credentials: 'include',
			headers: this.headersFor(config),
			body: config.body
		});
	}

	static async put<T>(path: string, config: IConfig): Promise<IResponse<T>> {
		return this.execute<T>(path, {
			method: 'PUT',
			credentials: 'include',
			headers: this.headersFor(config),
			body: config.body
		});
	}

	static async patch<T>(path: string, config: IConfig): Promise<IResponse<T>> {
		return this.execute<T>(path, {
			method: 'PATCH',
			credentials: 'include',
			headers: this.headersFor(config),
			body: config.body
		});
	}

	static async delete<T>(path: string, config?: IConfig): Promise<IResponse<T>> {
		return this.execute<T>(path, {
			method: 'DELETE',
			credentials: 'include',
			headers: this.headersFor(config ?? {}),
			body: config?.body
		});
	}

	/** JSON bodies are declared; FormData bodies are left for the browser to type. */
	private static headersFor(config: IConfig): Record<string, string> {
		const headers: Record<string, string> = { ...config.headers };
		if (typeof config.body === 'string') {
			headers['Content-Type'] = 'application/json';
		}
		return headers;
	}

	static request$<T>(path: string, config: IConfig = {}): Observable<T | Error> {
		const method = config.method || 'GET';
		const headers: Record<string, string> = {
			'Content-Type': 'application/json',
			...config.headers
		};

		const fetchOptions: RequestInit = {
			method,
			headers,
			credentials: 'include',
			...(config.body && { body: JSON.stringify(config.body) })
		};

		return fromFetch(`${HttpClient.baseUrl}${path}`, fetchOptions).pipe(
			switchMap((response): Promise<T> => {
				if (!response.ok) {
					return response.json().then((err) => {
						throw new Error((err as { message?: string })?.message || 'Request failed');
					});
				}
				return response.json() as Promise<T>;
			}),
			catchError((err: unknown) => {
				console.error(`[HttpClient] ${method} ${path}`, err);
				return of(new Error('Something went wrong'));
			})
		);
	}
}
