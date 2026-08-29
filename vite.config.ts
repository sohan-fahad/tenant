import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { playwright } from '@vitest/browser-playwright';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// The `@app/*` -> src/lib/server/api alias is declared once in svelte.config.js
	// (`kit.alias`), which feeds both Vite resolution and the generated tsconfig.
	oxc: {
		// src/lib/server/api's @wilt/core module/controller/service classes use
		// legacy TS decorators. Vite 8 transforms with oxc, not esbuild.
		//
		// oxc does infer this from tsconfig.json, but stating it explicitly keeps
		// the build working if that inference or the tsconfig ever changes.
		decorator: {
			legacy: true,
			emitDecoratorMetadata: true
		}
	},
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium' }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**'],
					setupFiles: ['./vitest-setup-client.ts']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
