import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { DirectMessagesService } from './direct-messages.service';
import { GetProfile } from 'src/auth/decorators/get-user.decorator';
import type { Profile } from '@prisma/client';
import { ProfilePipe } from 'src/auth/pipes/profile.pipe';

@Controller('direct-messages')
export class DirectMessagesController {
  constructor(private readonly directMessagesService: DirectMessagesService) {}

  @Get()
  findMessages(
    @GetProfile(ProfilePipe) profile: Profile,
    @Query('conversationId') conversationId: string,
    @Query('cursor') cursor?: string, // optional
  ) {
    if (!conversationId) {
      throw new BadRequestException('conversationId is required');
    }
    const BATCH_SIZE = 10;
    return this.directMessagesService.findMessagesWithCursor(
      conversationId,
      profile,
      BATCH_SIZE,
      cursor,
    );
  }
}
