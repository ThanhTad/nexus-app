import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { PrismaService } from 'src/prisma/prisma.service';
import type { Profile } from '@prisma/client';
import { GetProfile } from 'src/auth/decorators/get-user.decorator';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { ProfilePipe } from 'src/auth/pipes/profile.pipe';
import { CreateConversationDto } from './dto/create-conversation.dto';

@Controller('conversations')
@UseGuards(AuthGuard)
export class ConversationsController {
  constructor(
    private readonly conversationsService: ConversationsService,
    private prisma: PrismaService,
  ) {}

  /**
   * Endpoint để bắt đầu một cuộc trò chuyện.
   * Client sẽ gửi memberId của người mà họ muốn chat.
   * POST /api/conversations?memberId=<member_id>&serverId=<server_id>
   */
  @Post()
  async findOrCreate(
    @Body() createConversationDto: CreateConversationDto,
    @GetProfile(ProfilePipe) profileOne: Profile,
  ) {
    return this.conversationsService.getOrCreateByEmail(
      profileOne.id,
      createConversationDto.email,
    );
  }

  @Get()
  findAll(@GetProfile(ProfilePipe) profile: Profile) {
    return this.conversationsService.findAllForProfile(profile.id);
  }

  @Get(':conversationId')
  findOne(
    @Param('conversationId') conversationId: string,
    @GetProfile(ProfilePipe) profile: Profile,
  ) {
    return this.conversationsService.findOneForProfile(
      conversationId,
      profile.id,
    );
  }
}
