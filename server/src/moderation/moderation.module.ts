import { Module } from '@nestjs/common';
import { ModerationService } from './moderation.service';
import { BullModule } from '@nestjs/bullmq';
import { ModerationProcessor } from './moderation.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'moderation',
    }),
  ],
  providers: [ModerationService, ModerationProcessor],
  exports: [ModerationService],
})
export class ModerationModule {}
