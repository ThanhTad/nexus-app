import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { ChannelMemberGuard } from 'src/auth/guards/channel-member.guard';
import { ChatModule } from 'src/chat/chat.module';

@Module({
  imports: [ChatModule],
  controllers: [MessagesController],
  providers: [MessagesService, ChannelMemberGuard],
})
export class MessagesModule {}
