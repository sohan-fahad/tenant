import { error, type RequestHandler } from '@sveltejs/kit';

/**
 * Local-dev R2 proxy.
 *
 * In staging / production `R2_BASE_URL` points at the public CDN domain fronting
 * the bucket, so stored file URLs never touch this route. In local dev
 * `R2_BASE_URL` is empty, so `FileUploadService` emits `{origin}/r2/{key}` URLs
 * (see `resolveR2BaseUrl`) and this handler streams the object straight back out
 * of the R2 binding — which is what actually lets an uploaded logo *display*.
 *
 * These are brand assets (org logos, avatars) that are public by design — the
 * production CDN serves them unauthenticated — so this route is public too and
 * only reads from the bucket.
 */
export const GET: RequestHandler = async ({ params, platform, setHeaders }) => {
	const key = params.key;
	const bucket = platform?.env?.R2;
	if (!key || !bucket) throw error(404, 'Not found');

	const object = await bucket.get(key);
	if (!object) throw error(404, 'Not found');

	setHeaders({
		'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
		'Cache-Control': 'public, max-age=3600',
		ETag: object.httpEtag
	});

	return new Response(object.body as ReadableStream, { status: 200 });
};
