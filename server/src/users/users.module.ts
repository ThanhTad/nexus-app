import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserSyncService } from './user-sync.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UserSyncService],
  exports: [UsersService, UserSyncService],
})
export class UsersModule {}
