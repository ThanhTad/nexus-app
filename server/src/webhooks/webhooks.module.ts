import { Module } from '@nestjs/common';
import { ClerkWebhookController } from './webhooks.controller';
import { ClerkWebhookService } from './webhooks.service';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [ClerkWebhookController],
  providers: [ClerkWebhookService],
})
export class WebhooksModule {}
