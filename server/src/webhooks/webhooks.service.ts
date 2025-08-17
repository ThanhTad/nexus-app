// server/src/webhooks/webhook.service.ts
import {
  Injectable,
  InternalServerErrorException,
  RawBodyRequest,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { Webhook } from 'svix';
import { ClerkWebhookEvent } from 'src/types/clerk';

type SvixHeaders = {
  'svix-id': string;
  'svix-timestamp': string;
  'svix-signature': string;
};

@Injectable()
export class ClerkWebhookService {
  private readonly svixWebhook: Webhook;

  constructor(private readonly configService: ConfigService) {
    const secret = this.configService.get<string>('CLERK_WEBHOOK_SECRET');
    if (!secret) {
      throw new InternalServerErrorException(
        'CLERK_WEBHOOK_SECRET is not configured in environment variables.',
      );
    }
    this.svixWebhook = new Webhook(secret);
  }

  /**
   * Xác minh một webhook request đến từ Clerk.
   * @param req - Đối tượng RawBodyRequest<Request> từ Express (có rawBody: Buffer).
   */
  verifyClerkWebhook(req: RawBodyRequest<Request>): ClerkWebhookEvent {
    const payload = req.rawBody;

    if (!payload) {
      throw new BadRequestException(
        'Raw body is not available. Ensure `rawBody: true` is set in NestFactory options.',
      );
    }

    const headers = ['svix-id', 'svix-timestamp', 'svix-signature'].reduce(
      (acc, key) => {
        const value = req.headers[key] as string | undefined;
        if (!value)
          throw new BadRequestException(`Missing required header: ${key}`);
        acc[key as keyof SvixHeaders] = value;
        return acc;
      },
      {} as SvixHeaders,
    );

    try {
      const verified = this.svixWebhook.verify(payload, headers);
      return verified as ClerkWebhookEvent;
    } catch (error) {
      if (error instanceof Error) {
        throw new BadRequestException(
          `Webhook signature verification failed: ${error.message}`,
        );
      }
      throw new BadRequestException('Webhook signature verification failed.');
    }
  }
}
