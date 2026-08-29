// The service module re-exports `@app/common` -> `@wilt/core`, whose decorators
// call `Reflect.defineMetadata` at import time, so the polyfill must load first.
import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { buildFileKey, resolveR2BaseUrl, slugify } from './fileUpload.service';

describe('resolveR2BaseUrl', () => {
	const origin = 'http://localhost:5173';

	it('falls back to the host /r2 proxy when the base URL is an empty string', () => {
		// Regression: `??` kept the empty string, so uploads returned a *relative*
		// `/<key>` URL that failed the org PATCH `.url()` check ("Logo must be a
		// valid URL"). An empty/whitespace value must be treated as unset.
		expect(resolveR2BaseUrl('', origin)).toBe(`${origin}/r2`);
		expect(resolveR2BaseUrl('   ', origin)).toBe(`${origin}/r2`);
	});

	it('falls back to the host /r2 proxy when the base URL is undefined', () => {
		expect(resolveR2BaseUrl(undefined, origin)).toBe(`${origin}/r2`);
	});

	it('uses the CDN base URL when set, trimming any trailing slash', () => {
		expect(resolveR2BaseUrl('https://cdn.example.com/', origin)).toBe('https://cdn.example.com');
		expect(resolveR2BaseUrl('https://cdn.example.com', origin)).toBe('https://cdn.example.com');
	});
});

describe('buildFileKey', () => {
	it('keeps a per-organization subfolder and produces a collision-safe, slugified key', () => {
		const key = buildFileKey('org-logos/abc123org', 'My Logo.PNG');
		expect(key).toMatch(/^org-logos\/abc123org\/\d+-[a-z0-9]+-my-logo\.png$/);
	});

	it('slugifies each folder segment', () => {
		const key = buildFileKey('org-logos/Acme Inc', 'x.png');
		expect(key.startsWith('org-logos/acme-inc/')).toBe(true);
	});
});

describe('slugify', () => {
	it('lowercases and collapses non-alphanumerics to hyphens', () => {
		expect(slugify('  Acme  Inc! ')).toBe('acme-inc');
	});

	it('falls back to "misc" for empty input', () => {
		expect(slugify('   ')).toBe('misc');
	});
});
