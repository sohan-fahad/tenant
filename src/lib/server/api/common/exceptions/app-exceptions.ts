import { HttpException } from '@wilt/core';

/**
 * @wilt/core's built-in HttpException subclasses only carry a plain message —
 * these wrap the response in { code, message, details? } so `app.module.ts`'s
 * onError can produce a `{success:false, message, error:{code, message,
 * details?}, timestamp}` envelope (see common/helpers/response.helper.ts).
 */
export interface AppExceptionResponse {
	code: string;
	message: string;
	details?: unknown;
}

export class AppException extends HttpException {
	constructor(statusCode: number, code: string, message: string, details?: unknown) {
		super({ code, message, ...(details !== undefined && { details }) }, statusCode);
		this.name = this.constructor.name;
	}
}

export class BadRequestException extends AppException {
	constructor(message = 'Bad request', details?: unknown) {
		super(400, 'BAD_REQUEST', message, details);
	}
}

export class UnauthorizedException extends AppException {
	constructor(message = 'Unauthorized') {
		super(401, 'UNAUTHORIZED', message);
	}
}

export class ForbiddenException extends AppException {
	constructor(message = 'Forbidden') {
		super(403, 'FORBIDDEN', message);
	}
}

/** Always appends " not found" to whatever resource name is passed. */
export class NotFoundException extends AppException {
	constructor(resource = 'Resource') {
		super(404, 'NOT_FOUND', `${resource} not found`);
	}
}

export class ConflictException extends AppException {
	/**
	 * `details` carries machine-readable context the client needs to act on —
	 * the routine scheduler sends `{ conflicts: string[] }` so the confirm dialog
	 * can list every overlap before the user re-submits with `force: true`.
	 */
	constructor(message = 'Conflict', details?: unknown) {
		super(409, 'CONFLICT', message, details);
	}
}

export class ValidationException extends AppException {
	constructor(errors: Record<string, string[]>) {
		super(422, 'VALIDATION_ERROR', 'Validation failed', errors);
	}
}

export class InternalException extends AppException {
	constructor(message = 'Internal server error') {
		super(500, 'INTERNAL_ERROR', message);
	}
}
