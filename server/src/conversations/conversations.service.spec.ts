import { Test, TestingModule } from '@nestjs/testing';
import { ConversationsService } from './conversations.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Conversation, Profile, Server } from '@prisma/client';

describe('ConversationsService', () => {
  let service: ConversationsService;
  let prismaMock: DeepMockProxy<PrismaService>;

  const fixedDate = new Date('2025-10-06T11:29:04.867Z');
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(fixedDate);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  // --- Fixtures ---
  const profileOne: Profile = {
    id: 'profile-id-1',
    userId: 'user-1',
    name: 'User One',
    email: 'one@test.com',
    imageUrl: '1.jpg',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };
  const profileTwo: Profile = {
    id: 'profile-id-2',
    userId: 'user-2',
    name: 'User Two',
    email: 'two@test.com',
    imageUrl: '2.jpg',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };
  const mockConversation: Conversation & {
    profileOne: Profile;
    profileTwo: Profile;
  } = {
    id: 'conversation-id-1',
    profileOneId: profileOne.id,
    profileTwoId: profileTwo.id,
    lastMessageAt: fixedDate,
    profileOne: profileOne,
    profileTwo: profileTwo,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConversationsService,
        { provide: PrismaService, useValue: mockDeep<PrismaService>() },
      ],
    }).compile();

    service = module.get<ConversationsService>(ConversationsService);
    prismaMock = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // --- Test Suite cho `getOrCreate` ---
  describe('getOrCreate', () => {
    it('should return an existing conversation if found', async () => {
      // Arrange
      prismaMock.conversation.findUnique.mockResolvedValue(mockConversation);

      // Act
      const result = await service.getOrCreate(profileOne.id, profileTwo.id);

      // Assert
      expect(result).toEqual(mockConversation);
      expect(prismaMock.conversation.findUnique).toHaveBeenCalledTimes(1);
      expect(prismaMock.server.findFirst).not.toHaveBeenCalled(); // Không cần kiểm tra server chung
      expect(prismaMock.conversation.create).not.toHaveBeenCalled(); // Không tạo mới
    });

    it('should create a new conversation if not found and users share a server', async () => {
      // Arrange
      prismaMock.conversation.findUnique.mockResolvedValue(null);
      prismaMock.server.findFirst.mockResolvedValue({
        id: 'common-server-id',
      } as Server);
      prismaMock.conversation.create.mockResolvedValue(mockConversation);

      // Act
      const result = await service.getOrCreate(profileOne.id, profileTwo.id);

      // Assert
      expect(result).toEqual(mockConversation);
      expect(prismaMock.server.findFirst).toHaveBeenCalledTimes(1);
      expect(prismaMock.conversation.create).toHaveBeenCalledTimes(1);
    });

    it('should throw ForbiddenException if users do not share a server', async () => {
      // Arrange
      prismaMock.conversation.findUnique.mockResolvedValue(null);
      prismaMock.server.findFirst.mockResolvedValue(null); // Không có server chung

      // Act & Assert
      await expect(
        service.getOrCreate(profileOne.id, profileTwo.id),
      ).rejects.toThrow(
        new ForbiddenException(
          'You can only start conversations with people you share a server with.',
        ),
      );
      expect(prismaMock.conversation.create).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if trying to create a conversation with oneself', async () => {
      // Arrange
      prismaMock.conversation.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.getOrCreate(profileOne.id, profileOne.id),
      ).rejects.toThrow(
        new BadRequestException('Cannot create a conversation with yourself.'),
      );
    });
  });
});
