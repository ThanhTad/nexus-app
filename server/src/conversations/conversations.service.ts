import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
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

    const profileOneServers = await this.prisma.server.findMany({
      where: { members: { some: { profileId: profileOneId } } },
      select: { id: true },
    });
    const serverIds = profileOneServers.map((s) => s.id);

    const commonServerMember = await this.prisma.member.findFirst({
      where: { profileId: profileTwoId, serverId: { in: serverIds } },
    });

    if (!commonServerMember) {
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
    return this.prisma.conversation.create({
      data: {
        profileOneId: p1Id,
        profileTwoId: p2Id,
        lastMessageAt: new Date(),
      },
      include: { profileOne: true, profileTwo: true },
    });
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

    return conversations.map((conversation) => {
      const otherProfile =
        conversation.profileOneId === profileId
          ? conversation.profileTwo
          : conversation.profileOne;
      return { ...conversation, otherProfile };
    });
  }
}
