import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ServersModule } from './servers/servers.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClerkModule } from './clerk/clerk.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { PrismaModule } from './prisma/prisma.module';
import { ChannelsModule } from './channels/channels.module';
import { MessagesModule } from './messages/messages.module';
import { MembersModule } from './members/members.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { BullModule } from '@nestjs/bullmq';
import { ModerationModule } from './moderation/moderation.module';
import { ConversationsModule } from './conversations/conversations.module';
import { DirectMessagesModule } from './direct-messages/direct-messages.module';
import { RedisModule } from './redis/redis.module';
import { GateWaysModule } from './gateways/gateways.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: process.env.NODE_ENV === 'development' ? 1000 : 20,
      },
    ]),

    ConfigModule.forRoot({
      isGlobal: true,
    }),
    EventEmitterModule.forRoot(),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('REDIS_HOST', 'localhost'),
          port: configService.get<number>('REDIS_PORT', 6379),
        },
      }),
    }),
    ClerkModule,
    AuthModule,
    UsersModule,
    ServersModule,
    WebhooksModule,
    PrismaModule,
    ChannelsModule,
    MessagesModule,
    MembersModule,
    ModerationModule,
    ConversationsModule,
    DirectMessagesModule,
    RedisModule,
    GateWaysModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
