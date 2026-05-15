import { Controller, Get, Query, BadRequestException, UseGuards } from '@nestjs/common';
import { DirectMessagesService } from './direct-messages.service';
import { GetProfile } from 'src/auth/decorators/get-user.decorator';
import type { Profile } from '@prisma/client';
import { ProfilePipe } from 'src/auth/pipes/profile.pipe';
import { GetMessagesDto } from 'src/messages/dto/get-messages.dto';
import { AuthGuard } from 'src/auth/guards/auth.guard';

@Controller('direct-messages')
@UseGuards(AuthGuard)
export class DirectMessagesController {
  constructor(private readonly directMessagesService: DirectMessagesService) { }

  @Get()
  findMessages(
    @GetProfile(ProfilePipe) profile: Profile,
    @Query('conversationId') conversationId: string,
    @Query() query: GetMessagesDto,
  ) {
    if (!conversationId) {
      throw new BadRequestException('conversationId is required');
    }

    return this.directMessagesService.findMessagesWithCursor(
      conversationId,
      profile,
      query.limit!,
      query.cursor,
    );
  }
}
