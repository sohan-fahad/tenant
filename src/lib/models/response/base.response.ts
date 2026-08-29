/** Mirror of the envelope built by `common/helpers/response.helper.ts`. */
export interface IApiBaseResponse<T> {
	success: boolean;
	message?: string;
	data: T;
	timestamp: string;
	requestId?: string;
	pagination?: IApiMeta;
}

export interface IApiMeta {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface IApiErrorResponse {
	success: false;
	message: string;
	error: {
		code: string;
		message: string;
		details?: unknown;
	};
	timestamp: string;
	requestId?: string;
}
