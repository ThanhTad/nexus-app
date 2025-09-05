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
import type { Profile } from '@prisma/client';

@Controller('channels/:channelId/messages')
@UseGuards(AuthGuard, ChannelMemberGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  /**
   * Endpoint để lấy lịch sử tin nhắn của một channel.
   * Hỗ trợ phân trang dựa trên con trỏ (cursor).
   * GET /api/channels/:channelId/messages?cursor=<messageId>
   */
  @Get()
  findMessages(
    @Param('channelId') channelId: string,
    @Query('cursor') cursor?: string,
  ) {
    // Số lượng tin nhắn cần lấy mỗi lần, có thể lấy từ query param nếu muốn
    const batchSize = 15;

    return this.messagesService.findMessageWithCursor(
      channelId,
      batchSize,
      cursor,
    );
  }

  @Patch(':messageId')
  updateMessage(
    @Param('messageId') messageId: string,
    @Body('content') content: string,
    @Query('serverId') serverId: string,
    @Query('channelId') channelId: string,
    @GetProfile() profile: Profile,
  ) {
    return this.messagesService.updateMessage(
      messageId,
      content,
      profile,
      serverId,
      channelId,
    );
  }

  @Delete(':messageId')
  deleteMessage(
    @Param('messageId') messageId: string,
    @Query('serverId') serverId: string,
    @Query('channelId') channelId: string,
    @GetProfile() profile: Profile,
  ) {
    return this.messagesService.deleteMessage(
      messageId,
      profile,
      serverId,
      channelId,
    );
  }
}
