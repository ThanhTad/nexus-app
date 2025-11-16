import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChannelChatGateway } from 'src/gateways/channel-chat.gateway';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Channel, Member, MemberRole, Message, Profile } from '@prisma/client';

// --- Định nghĩa các kiểu dữ liệu tùy chỉnh cho kết quả của Prisma `select` ---
type MessageForUpdateCheck = {
  id: string;
  channelId: string;
  member: {
    profileId: string;
  };
};

type MessageForDeleteCheck = {
  id: string;
  channelId: string;
  member: {
    profileId: string;
  };
  channel: {
    serverId: string;
  };
};

describe('MessagesService', () => {
  let service: MessagesService;
  let prismaMock: DeepMockProxy<PrismaService>;
  let gatewayMock: DeepMockProxy<ChannelChatGateway>;

  const fixedDate = new Date('2025-10-06T11:29:04.867Z');
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(fixedDate);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  // --- Fixtures ---
  const mockProfile: Profile = {
    id: 'profile-id-1',
    userId: 'user-clerk-id-1',
    name: 'Test User',
    email: 'test@test.com',
    imageUrl: 'test.jpg',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  const mockMember: Member = {
    id: 'member-id-1',
    role: MemberRole.GUEST,
    profileId: mockProfile.id,
    serverId: 'server-id-1',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  const mockChannel: Channel = {
    id: 'channel-id-1',
    name: 'general',
    type: 'TEXT',
    profileId: 'owner-profile-id',
    serverId: 'server-id-1',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  const mockMessage: Message & { member: Member & { profile: Profile } } = {
    id: 'message-id-1',
    content: 'Hello World',
    fileUrl: null,
    memberId: mockMember.id,
    channelId: mockChannel.id,
    deleted: false,
    createdAt: fixedDate,
    updatedAt: fixedDate,
    member: { ...mockMember, profile: mockProfile },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagesService,
        { provide: PrismaService, useValue: mockDeep<PrismaService>() },
        {
          provide: ChannelChatGateway,
          useValue: mockDeep<ChannelChatGateway>(),
        },
      ],
    }).compile();

    service = module.get<MessagesService>(MessagesService);
    prismaMock = module.get(PrismaService);
    gatewayMock = module.get(ChannelChatGateway);

    (gatewayMock.server.to as jest.Mock).mockReturnValue({
      emit: jest.fn(),
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // --- Test Suite cho `findMessageWithCursor` ---
  describe('findMessageWithCursor', () => {
    const batchSize = 15;

    it('should throw NotFoundException if channel is not found', async () => {
      // Arrange
      prismaMock.channel.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.findMessageWithCursor(
          mockChannel.id,
          mockProfile,
          batchSize,
          undefined,
        ),
      ).rejects.toThrow(new NotFoundException('Channel not found'));
    });

    it('should throw ForbiddenException if user is not a member of the server', async () => {
      // Arrange
      prismaMock.channel.findUnique.mockResolvedValue(mockChannel);
      prismaMock.member.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.findMessageWithCursor(
          mockChannel.id,
          mockProfile,
          batchSize,
          undefined,
        ),
      ).rejects.toThrow(
        new ForbiddenException(
          'You do not have permission to view messages in this channel',
        ),
      );
    });

    it('should fetch initial messages successfully if user is a member', async () => {
      // Arrange
      const messages: Message[] = Array.from({ length: batchSize }, (_, i) => ({
        ...mockMessage,
        id: `message-id-${i + 1}`,
      }));
      prismaMock.channel.findUnique.mockResolvedValue(mockChannel);
      prismaMock.member.findFirst.mockResolvedValue(mockMember);
      prismaMock.message.findMany.mockResolvedValue(messages);

      // Act
      const result = await service.findMessageWithCursor(
        mockChannel.id,
        mockProfile,
        batchSize,
        undefined,
      );

      // Assert
      expect(result.items).toEqual(messages);
      expect(result.nextCursor).toEqual(messages[messages.length - 1].id);
      expect(prismaMock.channel.findUnique).toHaveBeenCalledWith({
        where: { id: mockChannel.id },
        select: { id: true, serverId: true },
      });
      expect(prismaMock.member.findFirst).toHaveBeenCalledWith({
        where: { serverId: mockChannel.serverId, profileId: mockProfile.id },
        select: { id: true },
      });
      expect(prismaMock.message.findMany).toHaveBeenCalledWith({
        take: batchSize,
        where: { channelId: mockChannel.id },
        include: { member: { include: { profile: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should fetch subsequent messages with cursor', async () => {
      // Arrange
      const cursor = 'cursor-message-id';
      const messages: Message[] = [];
      prismaMock.channel.findUnique.mockResolvedValue(mockChannel);
      prismaMock.member.findFirst.mockResolvedValue(mockMember);
      prismaMock.message.findMany.mockResolvedValue(messages);

      // Act
      const result = await service.findMessageWithCursor(
        mockChannel.id,
        mockProfile,
        batchSize,
        cursor,
      );

      // Assert
      expect(result.items).toEqual(messages);
      expect(result.nextCursor).toBeNull();
      expect(prismaMock.message.findMany).toHaveBeenCalledWith({
        take: batchSize,
        skip: 1,
        cursor: { id: cursor },
        where: { channelId: mockChannel.id },
        include: { member: { include: { profile: true } } },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return nextCursor as null if fewer messages than batchSize', async () => {
      // Arrange
      const messages: Message[] = Array.from(
        { length: batchSize - 1 },
        (_, i) => ({
          ...mockMessage,
          id: `message-id-${i + 1}`,
        }),
      );
      prismaMock.channel.findUnique.mockResolvedValue(mockChannel);
      prismaMock.member.findFirst.mockResolvedValue(mockMember);
      prismaMock.message.findMany.mockResolvedValue(messages);

      // Act
      const result = await service.findMessageWithCursor(
        mockChannel.id,
        mockProfile,
        batchSize,
        undefined,
      );

      // Assert
      expect(result.items).toEqual(messages);
      expect(result.nextCursor).toBeNull();
    });
  });

  // --- Test Suite cho `updateMessage` ---
  describe('updateMessage', () => {
    const newContent = 'Updated content';

    it('should throw BadRequestException if content is empty or whitespace', async () => {
      // Act & Assert
      await expect(
        service.updateMessage(mockMessage.id, '', mockProfile),
      ).rejects.toThrow(
        new BadRequestException('Message content cannot be empty'),
      );
      await expect(
        service.updateMessage(mockMessage.id, '   ', mockProfile),
      ).rejects.toThrow(
        new BadRequestException('Message content cannot be empty'),
      );
    });

    it('should throw NotFoundException if message is not found', async () => {
      // Arrange
      prismaMock.message.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.updateMessage(mockMessage.id, newContent, mockProfile),
      ).rejects.toThrow(
        new NotFoundException('Message not found or has been deleted'),
      );
    });

    it('should throw ForbiddenException if user is not the owner', async () => {
      // Arrange
      const messageByOther: MessageForUpdateCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: 'profile-id-2' },
      };
      prismaMock.message.findFirst.mockResolvedValue(
        messageByOther as unknown as Message,
      );

      // Act & Assert
      await expect(
        service.updateMessage(mockMessage.id, newContent, mockProfile),
      ).rejects.toThrow(new ForbiddenException('You cannot edit this message'));
    });

    it('should update message and emit event if user is the owner', async () => {
      // Arrange
      const updatedMessage = {
        ...mockMessage,
        content: newContent,
        updatedAt: fixedDate,
      };
      const messageToCheck: MessageForUpdateCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: mockProfile.id },
      };
      prismaMock.message.findFirst.mockResolvedValue(
        messageToCheck as unknown as Message,
      );
      prismaMock.message.update.mockResolvedValue(updatedMessage);

      // Act
      const result = await service.updateMessage(
        mockMessage.id,
        newContent,
        mockProfile,
      );

      // Assert
      expect(result).toEqual(updatedMessage);
      expect(prismaMock.message.findFirst).toHaveBeenCalledWith({
        where: { id: mockMessage.id, deleted: false },
        select: {
          id: true,
          channelId: true,
          member: { select: { profileId: true } },
        },
      });
      expect(prismaMock.message.update).toHaveBeenCalledWith({
        where: { id: mockMessage.id },
        data: { content: newContent },
        include: { member: { include: { profile: true } } },
      });
      expect(gatewayMock.server.to).toHaveBeenCalledWith(mockChannel.id);
      expect(gatewayMock.server.to(mockChannel.id).emit).toHaveBeenCalledWith(
        `chat:${mockChannel.id}:messages:update`,
        updatedMessage,
      );
    });
  });

  // --- Test Suite cho `deleteMessage` ---
  describe('deleteMessage', () => {
    const deletedMessage = {
      ...mockMessage,
      deleted: true,
      content: 'This message has been deleted.',
      fileUrl: null,
      updatedAt: fixedDate,
    };

    it('should throw NotFoundException if message is not found', async () => {
      // Arrange
      prismaMock.message.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.deleteMessage(mockMessage.id, mockProfile),
      ).rejects.toThrow(
        new NotFoundException('Message not found or has been deleted'),
      );
    });

    it('should throw ForbiddenException if user is not a member of the server', async () => {
      // Arrange
      const messageForDelete: MessageForDeleteCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: 'owner-profile-id' },
        channel: { serverId: mockChannel.serverId },
      };
      prismaMock.message.findUnique.mockResolvedValue(
        messageForDelete as unknown as Message,
      );
      prismaMock.member.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.deleteMessage(mockMessage.id, mockProfile),
      ).rejects.toThrow(
        new ForbiddenException('You are not a member of this server'),
      );
    });

    it('should delete message and emit event if user is the owner', async () => {
      // Arrange
      const ownerProfile = { ...mockProfile, id: 'owner-profile-id' };
      const ownerMember = {
        ...mockMember,
        profileId: 'owner-profile-id',
        role: MemberRole.GUEST,
      };
      const messageForDelete: MessageForDeleteCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: ownerProfile.id },
        channel: { serverId: mockChannel.serverId },
      };
      prismaMock.message.findUnique.mockResolvedValue(
        messageForDelete as unknown as Message,
      );
      prismaMock.member.findFirst.mockResolvedValue(ownerMember);
      prismaMock.message.update.mockResolvedValue(deletedMessage);

      // Act
      const result = await service.deleteMessage(mockMessage.id, ownerProfile);

      // Assert
      expect(result).toEqual(deletedMessage);
      expect(prismaMock.message.findUnique).toHaveBeenCalledWith({
        where: { id: mockMessage.id, deleted: false },
        select: {
          id: true,
          channelId: true,
          member: { select: { profileId: true } },
          channel: { select: { serverId: true } },
        },
      });
      expect(prismaMock.member.findFirst).toHaveBeenCalledWith({
        where: { serverId: mockChannel.serverId, profileId: ownerProfile.id },
        select: { role: true },
      });
      expect(prismaMock.message.update).toHaveBeenCalledWith({
        where: { id: mockMessage.id },
        data: {
          deleted: true,
          content: 'This message has been deleted.',
          fileUrl: null,
        },
        include: { member: { include: { profile: true } } },
      });
      expect(gatewayMock.server.to).toHaveBeenCalledWith(mockChannel.id);
      expect(gatewayMock.server.to(mockChannel.id).emit).toHaveBeenCalledWith(
        `chat:${mockChannel.id}:messages:update`,
        deletedMessage,
      );
    });

    it('should delete message and emit event if user is an ADMIN', async () => {
      // Arrange
      const adminMember = { ...mockMember, role: MemberRole.ADMIN };
      const messageForDelete: MessageForDeleteCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: 'other-profile-id' },
        channel: { serverId: mockChannel.serverId },
      };
      prismaMock.message.findUnique.mockResolvedValue(
        messageForDelete as unknown as Message,
      );
      prismaMock.member.findFirst.mockResolvedValue(adminMember);
      prismaMock.message.update.mockResolvedValue(deletedMessage);

      // Act
      const result = await service.deleteMessage(mockMessage.id, mockProfile);

      // Assert
      expect(result).toEqual(deletedMessage);
      expect(prismaMock.message.update).toHaveBeenCalledWith({
        where: { id: mockMessage.id },
        data: {
          deleted: true,
          content: 'This message has been deleted.',
          fileUrl: null,
        },
        include: { member: { include: { profile: true } } },
      });
      expect(gatewayMock.server.to).toHaveBeenCalledWith(mockChannel.id);
      expect(gatewayMock.server.to(mockChannel.id).emit).toHaveBeenCalledWith(
        `chat:${mockChannel.id}:messages:update`,
        deletedMessage,
      );
    });

    it('should delete message and emit event if user is a MODERATOR', async () => {
      // Arrange
      const moderatorMember = { ...mockMember, role: MemberRole.MODERATOR };
      const messageForDelete: MessageForDeleteCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: 'other-profile-id' },
        channel: { serverId: mockChannel.serverId },
      };
      prismaMock.message.findUnique.mockResolvedValue(
        messageForDelete as unknown as Message,
      );
      prismaMock.member.findFirst.mockResolvedValue(moderatorMember);
      prismaMock.message.update.mockResolvedValue(deletedMessage);

      // Act
      const result = await service.deleteMessage(mockMessage.id, mockProfile);

      // Assert
      expect(result).toEqual(deletedMessage);
      expect(prismaMock.message.update).toHaveBeenCalledWith({
        where: { id: mockMessage.id },
        data: {
          deleted: true,
          content: 'This message has been deleted.',
          fileUrl: null,
        },
        include: { member: { include: { profile: true } } },
      });
      expect(gatewayMock.server.to).toHaveBeenCalledWith(mockChannel.id);
      expect(gatewayMock.server.to(mockChannel.id).emit).toHaveBeenCalledWith(
        `chat:${mockChannel.id}:messages:update`,
        deletedMessage,
      );
    });

    it('should throw ForbiddenException if user is GUEST and not owner', async () => {
      // Arrange
      const messageForDelete: MessageForDeleteCheck = {
        id: mockMessage.id,
        channelId: mockChannel.id,
        member: { profileId: 'other-profile-id' },
        channel: { serverId: mockChannel.serverId },
      };
      prismaMock.message.findUnique.mockResolvedValue(
        messageForDelete as unknown as Message,
      );
      prismaMock.member.findFirst.mockResolvedValue(mockMember);

      // Act & Assert
      await expect(
        service.deleteMessage(mockMessage.id, mockProfile),
      ).rejects.toThrow(
        new ForbiddenException('You cannot delete this message'),
      );
      expect(prismaMock.message.update).not.toHaveBeenCalled();
    });
  });
});
