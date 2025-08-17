import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Logger,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ClerkWebhookService } from './webhooks.service';
import { UserSyncService } from 'src/users/user-sync.service';
import { Request } from 'express';

@Controller('webhooks/clerk')
export class ClerkWebhookController {
  private readonly logger = new Logger(ClerkWebhookController.name);

  constructor(
    private readonly clerkWebhookService: ClerkWebhookService,
    private readonly userSyncService: UserSyncService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK) // Luôn trả về 200 OK để Clerk biết đã nhận được
  async handleClerkWebhook(@Req() req: RawBodyRequest<Request>) {
    try {
      const verifiedEvent = this.clerkWebhookService.verifyClerkWebhook(req);

      await this.userSyncService.handleUserEvent(verifiedEvent);

      return { message: 'Webhook processed succesfully' };
    } catch (err) {
      if (err instanceof BadRequestException) {
        this.logger.warn(`Webhook verification failed: ${err.message}`, err);
        throw err;
      }

      this.logger.error('Internal error processing webhook:', err);
      throw new HttpException(
        'Internal server error while processing webhook',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
