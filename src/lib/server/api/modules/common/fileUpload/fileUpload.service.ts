import type { Context } from 'hono';
import { createId } from '@paralleldrive/cuid2';
import { Injectable } from '@app/common';

/**
 * Turn arbitrary text (course/batch names, filenames) into a safe R2 key
 * segment so folders stay predictable and greppable in the R2 dashboard.
 */
export function slugify(input: string): string {
	const slug = input
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'misc';
}

function slugifyFilename(name: string): string {
	const lastDot = name.lastIndexOf('.');
	const ext =
		lastDot > 0
			? name
					.slice(lastDot + 1)
					.toLowerCase()
					.replace(/[^a-z0-9]/g, '')
			: '';
	const base = slugify(lastDot > 0 ? name.slice(0, lastDot) : name);
	return ext ? `${base}.${ext}` : base;
}

/** Builds a "folder/timestamp-id-filename" key so uploads never collide. */
export function buildFileKey(folder: string, originalFilename: string): string {
	const safeFolder = folder
		.split('/')
		.map((segment) => slugify(segment))
		.join('/');
	const stamp = Date.now();
	return `${safeFolder}/${stamp}-${createId()}-${slugifyFilename(originalFilename)}`;
}

/**
 * Resolves the public base URL for stored files. Staging/production set
 * R2_BASE_URL to the CDN domain fronting the bucket directly; local dev leaves
 * it unset so files are served back through the running host via /r2/[...key].
 */
export function resolveR2BaseUrl(baseUrl: string | undefined, origin: string): string {
	// An empty / whitespace-only `R2_BASE_URL` (the local-dev default) is treated
	// exactly like "unset": we fall back to serving files back through this host
	// at `/r2/[...key]`. Using `??` here was the bug — it kept the empty string,
	// so uploads returned a *relative* `/<key>` URL that then failed the `.url()`
	// validation on the org PATCH ("Logo must be a valid URL").
	const cdn = baseUrl?.trim();
	return (cdn || `${origin}/r2`).replace(/\/+$/, '');
}

@Injectable()
export class FileUploadService {
	/** Uploads `file` under `folder` and returns its R2 key + public URL. */
	async upload(c: Context, file: File, folder: string): Promise<{ url: string; key: string }> {
		const env = c.env as CloudflareBindings;
		const key = buildFileKey(folder, file.name);

		await env.R2.put(key, await file.arrayBuffer(), {
			httpMetadata: { contentType: file.type || 'application/octet-stream' }
		});

		return { url: this.urlFor(c, key), key };
	}

	urlFor(c: Context, key: string): string {
		const env = c.env as CloudflareBindings;
		const origin = new URL(c.req.url).origin;
		return `${resolveR2BaseUrl(env.R2_BASE_URL, origin)}/${key}`;
	}

	/** Strips a known base URL (or the local /r2/ route) back down to the R2 key. */
	keyFromUrl(c: Context, fileUrl: string): string | null {
		const env = c.env as CloudflareBindings;
		const origin = new URL(c.req.url).origin;
		const prefix = `${resolveR2BaseUrl(env.R2_BASE_URL, origin)}/`;
		return fileUrl.startsWith(prefix) ? fileUrl.slice(prefix.length) : null;
	}

	async delete(c: Context, fileUrl: string): Promise<void> {
		const key = this.keyFromUrl(c, fileUrl);
		if (!key) return;
		await (c.env as CloudflareBindings).R2.delete(key);
	}
}
