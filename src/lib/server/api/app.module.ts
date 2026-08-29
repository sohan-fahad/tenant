import { secureHeaders } from 'hono/secure-headers';
import { swaggerUI } from '@hono/swagger-ui';

import { Module, createModule } from '@wilt/core';
import { requestLogger } from '@wilt/core/middleware';

import { CommonModule } from './modules/common/common.module';
import { OrganizationModule } from './modules/app/organization/organization.module';
import { MembersModule } from './modules/app/members/members.module';
import { InvitationsModule } from './modules/app/invitations/invitations.module';
import { RolesModule } from './modules/app/roles/roles.module';
import { PermissionsModule } from './modules/app/permissions/permissions.module';

import { authMiddleware } from './common/middleware/auth.middleware';
import { handleApiError } from './common/helpers/response.helper';
import { createAuth } from './lib/better-auth/config';
import { openApiDoc } from './openapi/openapi';

// Register every feature module here. `pnpm wilt generate module <name>`
// scaffolds a module folder; add its `<Name>Module` to this imports array.
@Module({
	imports: [
		CommonModule,
		OrganizationModule,
		MembersModule,
		InvitationsModule,
		RolesModule,
		PermissionsModule
	]
})
export class AppModule {}

// No CORS middleware — everything is same-origin, the API is mounted in-process
// under /api by src/hooks.server.ts rather than deployed as a separate Worker.
const app = createModule<CloudflareBindings>(AppModule, {
	middlewares: [
		secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }),
		requestLogger,
		authMiddleware
	]
});

/**
 * hooks.server.ts strips the `/api` mount prefix before handing the request to
 * this app, but Better Auth matches against its own `basePath` (`/api/auth`) —
 * so the prefix has to be put back before delegating, otherwise every auth
 * endpoint 404s.
 */
app.on(['GET', 'POST'], '/auth/*', (c) => {
	const url = new URL(c.req.url);
	url.pathname = `/api${url.pathname}`;
	return createAuth(c.env, url.origin).handler(new Request(url, c.req.raw));
});
app.get('/doc', (c) => c.json(openApiDoc));
app.get('/ui', swaggerUI({ url: '/api/doc' }));
app.get('/health', (c) => c.json({ message: 'OK', version: '1.0.0', name: 'API' }));

app.notFound((c) =>
	c.json(
		{
			success: false,
			message: 'Not Found',
			error: { code: 'NOT_FOUND', message: 'Not Found' },
			timestamp: new Date().toISOString()
		},
		404
	)
);

app.onError((err, c) => handleApiError(err, c));

export { app };
