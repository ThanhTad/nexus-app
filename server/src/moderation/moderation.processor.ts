// server/src/moderation/moderation.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ModerationService } from './moderation.service';
import { Logger } from '@nestjs/common';
import { Message } from '@prisma/client'; // Import type

@Processor('moderation')
export class ModerationProcessor extends WorkerHost {
  private readonly logger = new Logger(ModerationProcessor.name);

  constructor(private moderationService: ModerationService) {
    super();
  }

  // Xử lý job có tên 'checkMessage'
  async process(
    job: Job<{ message: Message & { member: any } }>,
  ): Promise<void> {
    this.logger.log(
      `Processing moderation job ${job.id} for message ${job.data.message.id}`,
    );
    await this.moderationService.checkAndModerateMessage(job.data.message);
  }
}
