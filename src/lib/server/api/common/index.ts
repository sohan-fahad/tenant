/**
 * Single import surface for controllers/services: `@app/common`.
 * Re-exports @wilt/core's decorators/DI alongside this app's response
 * envelopes, exception classes and auth types.
 */

// Decorators / DI / routing — straight from @wilt/core.
export {
	Module,
	Global,
	Controller,
	Get,
	Post,
	Put,
	Delete,
	Patch,
	Injectable,
	Inject,
	UseGuards,
	Reflector,
	SetMetadata,
	ZodValidate,
	QueryValidate,
	logger,
	Logger,
	LogLevel
} from '@wilt/core';

// Response envelopes
export {
	SuccessResponse,
	PaginatedResponse,
	type SuccessHttpStatusCode
} from './helpers/response.helper';

// Exceptions
export {
	AppException,
	BadRequestException,
	UnauthorizedException,
	ForbiddenException,
	NotFoundException,
	ConflictException,
	ValidationException,
	InternalException
} from './exceptions/app-exceptions';

// Auth
export { AuthGuard } from './guards/auth.guard';
export { RolesGuard } from './guards/roles.guard';
export { Roles } from './guards/roles.decorator';
// Org-scoped RBAC
export { OrgGuard } from './guards/org.guard';
export { PermissionsGuard } from './guards/permissions.guard';
export { RequirePermission } from './guards/require-permission.decorator';
export {
	getActiveMembership,
	getRoleAuthorization,
	missingPermissions,
	hasAllPermissions
} from './authorization/authorization';
export type {
	AuthenticatedUser,
	AuthenticatedSession,
	UserRole,
	Ctx,
	ActiveMembership,
	RoleAuthorization
} from '../context';
