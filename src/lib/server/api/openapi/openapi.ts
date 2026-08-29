// Hand-maintained OpenAPI document served at GET /api/doc and rendered by the
// Swagger UI at GET /api/ui. Add a path block per module as it is built.

const errorEnvelope = {
	type: 'object',
	properties: {
		success: { type: 'boolean', example: false },
		message: { type: 'string' },
		error: {
			type: 'object',
			properties: { code: { type: 'string' }, message: { type: 'string' }, details: {} }
		},
		timestamp: { type: 'string', format: 'date-time' }
	}
};

export const openApiDoc = {
	openapi: '3.0.0',
	info: {
		title: 'API',
		version: '1.0.0',
		description: 'Starter API. Mounted in-process under /api by SvelteKit.'
	},
	servers: [{ url: '/api' }],
	components: {
		schemas: { Error: errorEnvelope },
		securitySchemes: {
			cookieAuth: { type: 'apiKey', in: 'cookie', name: 'better-auth.session_token' }
		}
	},
	security: [{ cookieAuth: [] }],
	paths: {
		'/health': {
			get: {
				tags: ['System'],
				summary: 'Liveness probe',
				security: [],
				responses: { '200': { description: 'OK' } }
			}
		}
	}
};
