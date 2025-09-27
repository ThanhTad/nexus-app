import { Module } from '@nestjs/common';
import { ModerationService } from './moderation.service';
import { BullModule } from '@nestjs/bullmq';
import { ModerationProcessor } from './moderation.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'moderation', // Đăng ký để có thể tạo processor
    }),
  ],
  providers: [ModerationService, ModerationProcessor],
  exports: [ModerationService],
})
export class ModerationModule {}
