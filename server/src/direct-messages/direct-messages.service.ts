import { ForbiddenException, Injectable } from '@nestjs/common';
import { Profile } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class DirectMessagesService {
  constructor(private prisma: PrismaService) {}

  // direct-messages.service.ts
  async findMessagesWithCursor(
    conversationId: string,
    profile: Profile,
    batchSize: number,
    cursor?: string,
  ) {
    // 1. Check quyền
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ profileOneId: profile.id }, { profileTwoId: profile.id }],
      },
    });

    if (!conversation) {
      throw new ForbiddenException(
        'You do not have access to this conversation.',
      );
    }

    // 2. Pagination
    const messages = await this.prisma.directMessage.findMany({
      take: batchSize,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      where: { conversationId },
      include: { profile: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    // 3. Tính cursor kế tiếp
    const nextCursor =
      messages.length === batchSize ? messages[messages.length - 1].id : null;

    return { items: messages, nextCursor };
  }
}
