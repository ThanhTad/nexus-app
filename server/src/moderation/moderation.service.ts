// server/src/moderation/moderation.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Message } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { PerspectiveClient } from './perspective.client';

@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);
  private perspective?: PerspectiveClient;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {
    const apiKey = this.configService.get<string>('PERSPECTIVE_API_KEY');
    if (apiKey) {
      this.perspective = new PerspectiveClient(apiKey);
    } else {
      this.logger.warn(
        'PERSPECTIVE_API_KEY is not configured. Moderation is disabled.',
      );
    }
  }

  async checkAndModerateMessage(message: Message): Promise<void> {
    if (!message.content) return;

    try {
      const isToxic = await this.isMessageToxic(message.content);

      if (isToxic) {
        this.logger.warn(
          `Post-moderation: Toxic message found (ID: ${message.id}). Deleting.`,
        );

        const deletedMessage = await this.prisma.message.update({
          where: { id: message.id },
          data: {
            deleted: true,
            content:
              'This message was automatically removed by the moderation system.',
            fileUrl: null,
          },
          include: {
            member: { include: { profile: true } },
          },
        });

        this.eventEmitter.emit('message.moderated.deleted', deletedMessage);
      }
    } catch (error) {
      this.logger.error(
        `Error during post-moderation of message ${message.id}:`,
        (error as Error).message,
      );
    }
  }

  private async isMessageToxic(content: string): Promise<boolean> {
    if (!this.perspective) return false;

    try {
      const response = await this.perspective.analyze({
        comment: { text: content },
        requestedAttributes: {
          TOXICITY: {},
          SEVERE_TOXICITY: {},
          INSULT: {},
          THREAT: {},
        },
        languages: ['en', 'vi'],
      });

      const scores = response.attributeScores;
      if (!scores) return false;

      const toxicity = scores.TOXICITY?.summaryScore?.value ?? 0;
      const severeToxicity = scores.SEVERE_TOXICITY?.summaryScore?.value ?? 0;
      const insult = scores.INSULT?.summaryScore?.value ?? 0;
      const threat = scores.THREAT?.summaryScore?.value ?? 0;

      this.logger.log(
        `Moderation scores: TOX=${toxicity}, SEV=${severeToxicity}, INS=${insult}, THR=${threat}`,
      );

      return (
        toxicity > 0.8 || severeToxicity > 0.9 || insult > 0.85 || threat > 0.85
      );
    } catch (error) {
      this.logger.error(
        'Error calling Perspective API:',
        (error as Error).message,
      );
      return false;
    }
  }
}
