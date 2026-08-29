import adapter from '@sveltejs/adapter-cloudflare';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		// Deploys to Cloudflare Workers/Pages. The platform proxy lets
		// `event.platform.env` (incl. the D1 binding) work during `vite dev`.
		adapter: adapter({
			platformProxy: {
				configPath: 'wrangler.jsonc',
				persist: { path: '.wrangler/state/v3' }
			}
		}),
		// Backend code under src/lib/server/api imports itself through "@app/*" so
		// it stays framework-agnostic. Declared here rather than as a tsconfig
		// "paths" entry — SvelteKit generates those itself and warns when the
		// project's tsconfig overrides them.
		alias: {
			'@app': './src/lib/server/api',
			'@app/*': './src/lib/server/api/*'
		}
	}
};

export default config;
