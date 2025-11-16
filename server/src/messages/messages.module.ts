import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { ChannelMemberGuard } from 'src/auth/guards/channel-member.guard';
import { GateWaysModule } from 'src/gateways/gateways.module';

@Module({
  imports: [GateWaysModule],
  controllers: [MessagesController],
  providers: [MessagesService, ChannelMemberGuard],
})
export class MessagesModule {}
