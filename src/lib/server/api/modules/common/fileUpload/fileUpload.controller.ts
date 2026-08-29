import { Context } from 'hono';
import {
	BadRequestException,
	Controller,
	Inject,
	Post,
	SuccessResponse,
	UseGuards
} from '@app/common';
import { AuthGuard } from '@app/common/guards/auth.guard';
import { FileUploadService } from './fileUpload.service';

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15MB
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB for image folders

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'];

/**
 * Top-level folders a signed-in user may upload into. `image: true` folders are
 * capped tighter and restricted to image content types (org logos, avatars).
 * Authorisation is a plain `AuthGuard` here — the org-scoped RBAC lives on the
 * resource that *stores* the returned URL (e.g. `org:update` on the org PATCH).
 */
const ALLOWED_FOLDERS: Record<string, { image: boolean }> = {
	'org-logos': { image: true },
	avatars: { image: true }
};

@Controller('/upload')
@UseGuards(AuthGuard)
export class FileUploadController {
	constructor(@Inject(FileUploadService) private readonly fileUploadService: FileUploadService) {}

	@Post()
	async upload(c: Context) {
		const form = await c.req.formData();
		const file = form.get('file');
		const folder = String(form.get('folder') ?? '').trim();

		if (!(file instanceof File)) throw new BadRequestException('No file provided');
		if (file.size === 0) throw new BadRequestException('File is empty');

		const topFolder = folder.split('/')[0];
		const rules = ALLOWED_FOLDERS[topFolder];
		if (!rules) {
			throw new BadRequestException(`Unsupported upload folder: ${topFolder || '(none)'}`);
		}

		if (rules.image) {
			if (!IMAGE_TYPES.includes(file.type)) {
				throw new BadRequestException('Only PNG, JPEG, WebP, SVG or GIF images are allowed');
			}
			if (file.size > MAX_IMAGE_BYTES) throw new BadRequestException('Image exceeds the 2MB limit');
		} else if (file.size > MAX_FILE_BYTES) {
			throw new BadRequestException('File exceeds the 15MB limit');
		}

		const { url, key } = await this.fileUploadService.upload(c, file, folder);
		return SuccessResponse(c, { url, key }, 'File uploaded', 201);
	}
}
