import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ConversationsService {
  constructor(private prisma: PrismaService) {}

  private async validateProfiles(profileOneId: string, profileTwoId: string) {
    if (profileOneId === profileTwoId) {
      throw new BadRequestException(
        'Cannot create a conversation with yourself.',
      );
    }

    // A single query to find if a common server exists
    const commonServer = await this.prisma.server.findFirst({
      where: {
        // Use AND to ensure both conditions are met in the same server record
        AND: [
          {
            members: {
              some: { profileId: profileOneId },
            },
          },
          {
            members: {
              some: { profileId: profileTwoId },
            },
          },
        ],
      },
      // We only need to know if it exists, so we select a minimal field
      // This is slightly more efficient as it reduces data transfer
      select: {
        id: true,
      },
    });

    if (!commonServer) {
      throw new ForbiddenException(
        'You can only start conversations with people you share a server with.',
      );
    }
  }

  async findConversation(profileOneId: string, profileTwoId: string) {
    const [p1Id, p2Id] = [profileOneId, profileTwoId].sort();
    return this.prisma.conversation.findUnique({
      where: {
        profileOneId_profileTwoId: { profileOneId: p1Id, profileTwoId: p2Id },
      },
      include: { profileOne: true, profileTwo: true },
    });
  }

  async createConversation(profileOneId: string, profileTwoId: string) {
    const [p1Id, p2Id] = [profileOneId, profileTwoId].sort();
    try {
      return await this.prisma.conversation.create({
        data: {
          profileOneId: p1Id,
          profileTwoId: p2Id,
          lastMessageAt: new Date(),
        },
        include: { profileOne: true, profileTwo: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        // Lỗi xảy ra do race condition, cuộc trò chuyện đã được tạo.
        // Query lại để trả về kết quả đúng.
        return this.findConversation(p1Id, p2Id);
      }
      // Ném lại các lỗi khác
      throw error;
    }
  }

  async getOrCreate(profileOneId: string, profileTwoId: string) {
    const [p1Id, p2Id] = [profileOneId, profileTwoId].sort();

    let conversation = await this.findConversation(p1Id, p2Id);
    if (!conversation) {
      await this.validateProfiles(p1Id, p2Id);
      conversation = await this.createConversation(p1Id, p2Id);
    }
    return conversation;
  }

  async findAllForProfile(profileId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: { OR: [{ profileOneId: profileId }, { profileTwoId: profileId }] },
      include: {
        profileOne: true,
        profileTwo: true,
        directMessages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    // Return the data directly without the .map()
    return conversations;
  }

  async findOneForProfile(conversationId: string, profileId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ profileOneId: profileId }, { profileTwoId: profileId }],
      },
      include: { profileOne: true, profileTwo: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    return conversation;
  }

  async getOrCreateByEmail(profileOneId: string, profileTwoEmail: string) {
    const profileTwo = await this.prisma.profile.findUnique({
      where: { email: profileTwoEmail },
    });

    if (!profileTwo) {
      throw new NotFoundException(
        `No user found with email: ${profileTwoEmail}`,
      );
    }

    if (profileOneId == profileTwo.id) {
      throw new BadRequestException(
        'Cannot create a conversation with yourself',
      );
    }

    return this.getOrCreate(profileOneId, profileTwo.id);
  }
}
