import type { Context } from 'hono';
import type { AppExceptionResponse } from '@app/common/exceptions/app-exceptions';

export type SuccessHttpStatusCode = 200 | 201;

function getSafe<T>(c: Context, key: string): T | undefined {
	try {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		return c.get(key as any) as T;
	} catch {
		return undefined;
	}
}

/**
 * Standard success envelope. Key order and the conditional `message` omission
 * must stay stable — the client's `IApiBaseResponse<T>` parsing depends on it.
 */
export function SuccessResponse<T>(
	c: Context,
	data: T,
	message?: string,
	status: SuccessHttpStatusCode = 200
): Response {
	const requestId = getSafe<string>(c, 'requestId');
	const body = {
		success: true as const,
		data,
		...(message !== undefined && message !== '' && { message }),
		timestamp: new Date().toISOString(),
		...(requestId !== undefined && { requestId })
	};
	return c.json(body, status);
}

export function PaginatedResponse<T>(
	c: Context,
	data: T[],
	page: number,
	limit: number,
	total: number,
	message?: string
): Response {
	const requestId = getSafe<string>(c, 'requestId');
	const totalPages = Math.ceil(total / limit);
	const body = {
		success: true as const,
		data,
		...(message !== undefined && message !== '' && { message }),
		timestamp: new Date().toISOString(),
		pagination: {
			page,
			limit,
			total,
			totalPages
		},
		...(requestId !== undefined && { requestId })
	};
	return c.json(body, 200);
}

function isStructuredError(x: unknown): x is AppExceptionResponse {
	return typeof x === 'object' && x !== null && 'code' in x && 'message' in x;
}

function deriveCodeFromStatus(status: number): string {
	switch (status) {
		case 400:
			return 'BAD_REQUEST';
		case 401:
			return 'UNAUTHORIZED';
		case 403:
			return 'FORBIDDEN';
		case 404:
			return 'NOT_FOUND';
		case 409:
			return 'CONFLICT';
		case 422:
			return 'VALIDATION_ERROR';
		default:
			return 'INTERNAL_ERROR';
	}
}

/**
 * Global error handler. Detects @wilt/core's HttpException (and our AppException
 * subclasses) by duck-typing getStatus()/getResponse().
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export function handleApiError(err: Error, c: Context): Response {
	const requestId = getSafe<string>(c, 'requestId');
	const getStatus = (err as any).getStatus;
	const getResponse = (err as any).getResponse;

	if (typeof getStatus === 'function' && typeof getResponse === 'function') {
		const statusCode: number = getStatus.call(err);
		const response = getResponse.call(err);

		if (isStructuredError(response)) {
			const body = {
				success: false as const,
				message: response.message,
				error: {
					code: response.code,
					message: response.message,
					...(response.details !== undefined && { details: response.details })
				},
				timestamp: new Date().toISOString(),
				...(requestId !== undefined && { requestId })
			};
			return c.json(body, statusCode as any);
		}

		// Defensive fallback for a bare @wilt/core exception thrown without our
		// AppException wrapper (shouldn't happen if all call sites use the wrapper).
		const message =
			typeof response === 'string' ? response : ((response as any)?.message ?? 'Error');
		const code = deriveCodeFromStatus(statusCode);
		const body = {
			success: false as const,
			message,
			error: { code, message },
			timestamp: new Date().toISOString(),
			...(requestId !== undefined && { requestId })
		};
		return c.json(body, statusCode as any);
	}

	console.error('Unhandled error', (err as any)?.message, (err as any)?.stack);
	const body = {
		success: false as const,
		message: 'Internal server error',
		error: {
			code: 'INTERNAL_ERROR',
			message: 'Internal server error'
		},
		timestamp: new Date().toISOString(),
		...(requestId !== undefined && { requestId })
	};
	return c.json(body, 500);
}
/* eslint-enable @typescript-eslint/no-explicit-any */
