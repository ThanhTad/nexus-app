import { Test, TestingModule } from '@nestjs/testing';
import { DirectMessagesService } from './direct-messages.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { DirectMessage, Profile } from '@prisma/client';

describe('DirectMessagesService', () => {
  let service: DirectMessagesService;
  let prismaMock: DeepMockProxy<PrismaService>;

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
    userId: 'user-1',
    name: 'User One',
    email: 'one@test.com',
    imageUrl: '1.jpg',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };
  const mockDirectMessage: DirectMessage = {
    id: 'dm-id-1',
    content: 'Hello DM',
    fileUrl: null,
    profileId: mockProfile.id,
    conversationId: 'conversation-id-1',
    deleted: false,
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DirectMessagesService,
        { provide: PrismaService, useValue: mockDeep<PrismaService>() },
      ],
    }).compile();

    service = module.get<DirectMessagesService>(DirectMessagesService);
    prismaMock = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // --- Test Suite cho `findMessagesWithCursor` ---
  describe('findMessagesWithCursor', () => {
    const conversationId = 'conversation-id-1';
    const batchSize = 10;

    it('should fetch initial messages without a cursor', async () => {
      // Arrange
      const messages: DirectMessage[] = Array.from(
        { length: batchSize },
        (_, i) => ({
          ...mockDirectMessage,
          id: `dm-id-${i + 1}`,
        }),
      );
      prismaMock.directMessage.findMany.mockResolvedValue(messages);

      // Act
      const result = await service.findMessagesWithCursor(
        conversationId,
        mockProfile,
        batchSize,
      );

      // Assert
      expect(result.items).toEqual(messages);
      expect(result.nextCursor).toEqual(messages[messages.length - 1].id);
      expect(prismaMock.directMessage.findMany).toHaveBeenCalledWith({
        take: batchSize,
        where: {
          conversationId: conversationId,
          conversation: {
            OR: [
              { profileOneId: mockProfile.id },
              { profileTwoId: mockProfile.id },
            ],
          },
        },
        include: { profile: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
    });

    it('should fetch subsequent messages with a cursor', async () => {
      // Arrange
      const cursor = 'cursor-dm-id';
      prismaMock.directMessage.findMany.mockResolvedValue([]);

      // Act
      await service.findMessagesWithCursor(
        conversationId,
        mockProfile,
        batchSize,
        cursor,
      );

      // Assert
      expect(prismaMock.directMessage.findMany).toHaveBeenCalledWith({
        take: batchSize,
        skip: 1,
        cursor: { id: cursor },
        where: {
          conversationId: conversationId,
          conversation: {
            OR: [
              { profileOneId: mockProfile.id },
              { profileTwoId: mockProfile.id },
            ],
          },
        },
        include: { profile: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
    });

    it('should return nextCursor as null if fewer messages than batchSize are returned', async () => {
      // Arrange
      const messages: DirectMessage[] = Array.from(
        { length: batchSize - 1 },
        (_, i) => ({
          ...mockDirectMessage,
          id: `dm-id-${i + 1}`,
        }),
      );
      prismaMock.directMessage.findMany.mockResolvedValue(messages);

      // Act
      const result = await service.findMessagesWithCursor(
        conversationId,
        mockProfile,
        batchSize,
      );

      // Assert
      expect(result.nextCursor).toBeNull();
    });
  });
});
