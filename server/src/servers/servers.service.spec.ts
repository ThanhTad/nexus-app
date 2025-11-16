//src\servers\servers.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { ServersService } from './servers.service';
import { PrismaService } from '../prisma/prisma.service';
import { MemberRole, Prisma, Profile, Server } from '@prisma/client';
import { CreateServerDto } from './dto/create-server.dto';
import { mockDeep, DeepMockProxy } from 'jest-mock-extended';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';

// Mock thư viện uuid để đảm bảo kết quả test luôn nhất quán
jest.mock('uuid', () => ({
  v4: () => 'mock-uuid-string',
}));

describe('ServersService', () => {
  let service: ServersService;
  let prismaMock: DeepMockProxy<PrismaService>;

  // --- Mock Date cố định ---
  const fixedDate = new Date('2024-01-01T00:00:00Z');
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(fixedDate);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  // --- Dữ liệu mẫu (Fixtures) ---
  const mockUserId = 'user-clerk-id-123';
  const mockProfile: Profile = {
    id: 'profile-id-abc',
    userId: mockUserId,
    name: 'Test User',
    imageUrl: 'test.jpg',
    email: 'test@example.com',
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServersService,
        {
          provide: PrismaService,
          useValue: mockDeep<PrismaService>(),
        },
      ],
    }).compile();

    service = module.get<ServersService>(ServersService);
    prismaMock = module.get(PrismaService);
  });

  // Đảm bảo mock được reset sau mỗi test
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // --- Test Suite cho phương thức `create` ---
  describe('create', () => {
    const createServerDto: CreateServerDto = {
      name: 'My Test Server',
      imageUrl: 'server.jpg',
    };

    it('should create a new server and make the creator an ADMIN', async () => {
      // Arrange
      const expectedServer: Server = {
        id: 'server-id-123',
        ...createServerDto,
        profileId: mockProfile.id,
        inviteCode: 'mock-uuid-string',
        createdAt: fixedDate,
        updatedAt: fixedDate,
      };
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      prismaMock.server.create.mockResolvedValue(expectedServer);

      // Act
      const result = await service.create(createServerDto, mockUserId);

      // Assert
      expect(result).toEqual(expectedServer);
      expect(prismaMock.profile.findUnique).toHaveBeenCalledWith({
        where: { userId: mockUserId },
      });
      expect(prismaMock.server.create).toHaveBeenCalledWith({
        data: {
          profileId: mockProfile.id,
          name: createServerDto.name,
          imageUrl: createServerDto.imageUrl,
          inviteCode: 'mock-uuid-string',
          channels: {
            create: [{ name: 'general', profileId: mockProfile.id }],
          },
          members: {
            create: [{ profileId: mockProfile.id, role: MemberRole.ADMIN }],
          },
        },
      });
    });

    it('should throw UnauthorizedException if the user profile is not found', async () => {
      // Arrange
      prismaMock.profile.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.create(createServerDto, 'unknown-user-id'),
      ).rejects.toThrow(new UnauthorizedException('Profile not found'));
      expect(prismaMock.server.create).not.toHaveBeenCalled();
    });
  });

  // --- Test Suite cho phương thức `findUserServer` ---
  describe('findUserServer', () => {
    it('should return a list of servers the user is a member of', async () => {
      // Arrange
      const mockServers: Server[] = [
        {
          id: 'server-1',
          name: 'Server 1',
          imageUrl: '1.jpg',
          profileId: 'p1',
          inviteCode: 'c1',
          createdAt: fixedDate,
          updatedAt: fixedDate,
        },
      ];
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      prismaMock.server.findMany.mockResolvedValue(mockServers);

      // Act
      const result = await service.findUserServer(mockUserId);

      // Assert
      expect(result).toEqual(mockServers);
      expect(prismaMock.server.findMany).toHaveBeenCalledWith({
        where: { members: { some: { profileId: mockProfile.id } } },
      });
    });

    it('should throw UnauthorizedException if the user profile is not found', async () => {
      // Arrange
      prismaMock.profile.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findUserServer('unknown-user-id')).rejects.toThrow(
        new UnauthorizedException('Profile not found'),
      );
    });
  });

  // --- Test Suite cho phương thức `updateInviteCode` ---
  describe('updateInviteCode', () => {
    const serverId = 'server-id-xyz';

    it('should update the invite code and return the updated server', async () => {
      // Arrange
      const updatedServer: Server = {
        id: serverId,
        inviteCode: 'mock-uuid-string',
        name: 'Updated Server',
        imageUrl: 'up.jpg',
        profileId: 'p1',
        createdAt: fixedDate,
        updatedAt: fixedDate,
      };
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      prismaMock.server.update.mockResolvedValue(updatedServer);

      // Act
      const result = await service.updateInviteCode(serverId, mockUserId);

      // Assert
      expect(result).toEqual(updatedServer);
      expect(prismaMock.server.update).toHaveBeenCalledWith({
        where: {
          id: serverId,
          members: {
            some: {
              profileId: mockProfile.id,
              role: { in: [MemberRole.ADMIN, MemberRole.MODERATOR] },
            },
          },
        },
        data: { inviteCode: 'mock-uuid-string' },
      });
    });

    it('should throw UnauthorizedException if the user profile is not found', async () => {
      prismaMock.profile.findUnique.mockResolvedValue(null);

      await expect(
        service.updateInviteCode(serverId, 'unknown-user-id'),
      ).rejects.toThrow(new UnauthorizedException('Profile not found'));
    });

    it('should throw NotFoundException if server not found or no permission', async () => {
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      // Giả lập Prisma ném lỗi P2025
      prismaMock.server.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: '5.0.0',
        }),
      );

      await expect(
        service.updateInviteCode(serverId, mockUserId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // --- Test Suite cho phương thức `joinServerByInvite` ---
  describe('joinServerByInvite', () => {
    const inviteCode = 'valid-invite-code';
    const serverWithMember: Server & { members: { profileId: string }[] } = {
      id: 'server-to-join',
      name: 'Joinable Server',
      imageUrl: 'join.jpg',
      profileId: 'p-owner',
      inviteCode: inviteCode,
      createdAt: fixedDate,
      updatedAt: fixedDate,
      members: [{ profileId: mockProfile.id }],
    };
    const serverWithoutMember: Server & { members: { profileId: string }[] } = {
      ...serverWithMember,
      members: [],
    };

    it('should allow a user to join a server with a valid invite code', async () => {
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      prismaMock.server.findUnique.mockResolvedValue(serverWithoutMember);
      prismaMock.server.update.mockResolvedValue(serverWithMember);

      const result = await service.joinServerByInvite(inviteCode, mockUserId);

      expect(result).toEqual(serverWithMember);
      expect(prismaMock.server.update).toHaveBeenCalledWith({
        where: { id: serverWithoutMember.id },
        data: {
          members: {
            create: { profileId: mockProfile.id, role: MemberRole.GUEST },
          },
        },
      });
    });

    it('should return the server directly if the user is already a member', async () => {
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      prismaMock.server.findUnique.mockResolvedValue(serverWithMember);

      const result = await service.joinServerByInvite(inviteCode, mockUserId);

      expect(result).toEqual(serverWithMember);
      expect(prismaMock.server.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if the invite code is invalid', async () => {
      prismaMock.profile.findUnique.mockResolvedValue(mockProfile);
      prismaMock.server.findUnique.mockResolvedValue(null);

      await expect(
        service.joinServerByInvite('invalid-code', mockUserId),
      ).rejects.toThrow(
        new NotFoundException('Server not found or you are already a member'),
      );
    });
  });
});
