import { Global, Module } from '@app/common';
import { FileUploadController } from './fileUpload/fileUpload.controller';
import { FileUploadService } from './fileUpload/fileUpload.service';

/**
 * Global so feature modules can `@Inject(FileUploadService)` without listing it
 * in their own `providers` array.
 */
@Global()
@Module({
	controllers: [FileUploadController],
	providers: [FileUploadService],
	exports: [FileUploadService]
})
export class CommonModule {}
