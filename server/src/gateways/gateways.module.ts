import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RedisModule } from 'src/redis/redis.module';
import { PresenceGateway } from './presence.gateway';
import { ChannelChatGateway } from './channel-chat.gateway';
import { DmGateway } from './dm.gateway';
import { SignalingGateway } from './signaling.gateway';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    RedisModule,
    BullModule.registerQueue({ name: 'moderation' }),
  ],
  providers: [PresenceGateway, ChannelChatGateway, DmGateway, SignalingGateway],
  exports: [PresenceGateway, ChannelChatGateway, DmGateway, SignalingGateway],
})
export class GateWaysModule {}
