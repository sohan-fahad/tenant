import { Module } from '@app/common';
import { MembersController } from './members.controller';
import { MembersService } from './members.service';

@Module({
	controllers: [MembersController],
	providers: [MembersService]
})
export class MembersModule {}
