import {
  Controller,
  Get,
  Param,
  UseGuards,
  Query,
  Patch,
  Body,
  Delete,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { ChannelMemberGuard } from 'src/auth/guards/channel-member.guard';
import { GetProfile } from 'src/auth/decorators/get-user.decorator';
import type { Message, Profile } from '@prisma/client';
import { ProfilePipe } from 'src/auth/pipes/profile.pipe';
import { GetMessagesDto } from './dto/get-messages.dto';

@Controller('channels/:channelId/messages')
@UseGuards(AuthGuard, ChannelMemberGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) { }

  /**
   * Endpoint để lấy lịch sử tin nhắn của một channel.
   * Hỗ trợ phân trang dựa trên con trỏ (cursor).
   * GET /api/channels/:channelId/messages?cursor=<messageId>
   */
  @Get()
  async findMessages(
    @Param('channelId') channelId: string,
    @GetProfile(ProfilePipe) profile: Profile,
    @Query() query: GetMessagesDto,
  ): Promise<{ items: Message[]; nextCursor: string | null }> {
    return this.messagesService.findMessageWithCursor(
      channelId,
      profile,
      query.limit!,
      query.cursor,
    );
  }

  @Patch(':messageId')
  updateMessage(
    @Param('messageId') messageId: string,
    @Body('content') content: string,
    @GetProfile(ProfilePipe) profile: Profile,
  ) {
    return this.messagesService.updateMessage(messageId, content, profile);
  }

  @Delete(':messageId')
  deleteMessage(
    @Param('messageId') messageId: string,
    @GetProfile(ProfilePipe) profile: Profile,
  ) {
    return this.messagesService.deleteMessage(messageId, profile);
  }
}
