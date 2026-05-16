import { Injectable } from '@nestjs/common';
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
    const messages = await this.prisma.directMessage.findMany({
      take: batchSize,
      ...(cursor && {
        skip: 1,
        cursor: { id: cursor },
      }),
      where: {
        conversationId: conversationId,
        conversation: {
          OR: [{ profileOneId: profile.id }, { profileTwoId: profile.id }],
        },
      },
      include: {
        profile: true,
        replyTo: {
          include: { profile: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    const nextCursor =
      messages.length === batchSize ? messages[messages.length - 1].id : null;

    return { items: messages, nextCursor };
  }
}
