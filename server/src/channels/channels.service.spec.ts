import { Test, TestingModule } from '@nestjs/testing';
import { ChannelsService } from './channels.service';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { PrismaService } from 'src/prisma/prisma.service';
import { Channel, ChannelType, Member, Prisma } from '@prisma/client';
import { CreateChannelDto } from './dto/create-channel.dto';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UpdateChannelDto } from './dto/update-channel.dto';

describe('ChannelsService', () => {
  let service: ChannelsService;
  let mockPrisma: DeepMockProxy<PrismaService>;

  const fixedDate = new Date('2025-10-06T11:29:04.867Z');
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(fixedDate);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  // --- Dữ liệu mẫu (Fixtures) ---
  const mockServerId = 'server-id-1';
  const mockMember: Member = {
    id: 'member-id-1',
    profileId: 'profile-id-1',
    role: 'ADMIN',
    serverId: mockServerId,
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };
  const mockChannel: Channel = {
    id: 'channel-id-1',
    name: 'text-channel',
    type: ChannelType.TEXT,
    profileId: 'profile-id-1',
    serverId: mockServerId,
    createdAt: fixedDate,
    updatedAt: fixedDate,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelsService,
        {
          provide: PrismaService,
          useValue: mockDeep<PrismaService>(),
        },
      ],
    }).compile();

    service = module.get<ChannelsService>(ChannelsService);
    mockPrisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new channel successfully', async () => {
      //Arrange
      const createChannelDto: CreateChannelDto = {
        name: 'new-channel',
        type: ChannelType.TEXT,
      };
      mockPrisma.channel.create.mockResolvedValue(mockChannel);

      //Act
      const result = await service.create(
        mockServerId,
        createChannelDto,
        mockMember,
      );

      //Assert
      expect(result).toEqual(mockChannel);
      expect(mockPrisma.channel.create).toHaveBeenCalledWith({
        data: {
          serverId: mockServerId,
          profileId: mockMember.profileId,
          name: 'new-channel',
          type: ChannelType.TEXT,
        },
      });
    });
  });

  describe('findAllForServer', () => {
    it('should return a list of channels for a given server', async () => {
      //Arrange
      const channels = [mockChannel];
      mockPrisma.channel.findMany.mockResolvedValue(channels);

      //Act
      const result = await service.findAllForServer(mockServerId);

      //Assert
      expect(result).toEqual(channels);
      expect(mockPrisma.channel.findMany).toHaveBeenCalledWith({
        where: {
          serverId: mockServerId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      });
    });

    it('should return an empty array if the server has no channels', async () => {
      //Arrange
      mockPrisma.channel.findMany.mockResolvedValue([]);

      //Act
      const result = await service.findAllForServer('unknown-server-id');

      //Assert
      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a specific channel if found in the server', async () => {
      //Arrange
      mockPrisma.channel.findFirst.mockResolvedValue(mockChannel);

      //Act
      const result = await service.findOne(mockChannel.id, mockServerId);

      //Assert
      expect(result).toEqual(mockChannel);
      expect(mockPrisma.channel.findFirst).toHaveBeenCalledWith({
        where: {
          id: mockChannel.id,
          serverId: mockServerId,
        },
      });
    });

    it('should throw NotFoundException if the channel is not found', async () => {
      //Arrange
      mockPrisma.channel.findFirst.mockResolvedValue(null);

      //Act & Assert
      await expect(
        service.findOne('unknown-channel-id', mockServerId),
      ).rejects.toThrow(
        new NotFoundException(
          `Channel with ID unknown-channel-id not found in this server.`,
        ),
      );
    });
  });

  describe('update', () => {
    const updateChannelId = 'channel-to-update-id';
    const updateChannelDto: UpdateChannelDto = {
      name: 'Updated Channel Name',
    };

    it('should update a channel successfully', async () => {
      //Arrange
      const mockUpdatedServer = {
        id: mockServerId,
        name: 'Test Server',
        imageUrl: 'img.url',
        inviteCode: 'some-code',
        profileId: 'some-profile-id',
        createdAt: fixedDate,
        updatedAt: fixedDate,
      };
      mockPrisma.server.update.mockResolvedValue(mockUpdatedServer);

      //Act
      const result = await service.update(
        mockServerId,
        updateChannelId,
        updateChannelDto,
        mockMember,
      );

      //Assert
      expect(result).toEqual(mockUpdatedServer);
      expect(mockPrisma.server.update).toHaveBeenCalledWith({
        where: {
          id: mockServerId,
          members: {
            some: { id: mockMember.id },
          },
        },
        data: {
          channels: {
            update: {
              where: {
                id: updateChannelId,
                NOT: { name: 'general' },
              },
              data: {
                name: updateChannelDto.name,
                type: updateChannelDto.type,
              },
            },
          },
        },
      });
    });

    it('should throw ForbiddenException when trying to update name to "general"', async () => {
      //Arrange
      const updateChannelWithGeneral: UpdateChannelDto = { name: 'general' };

      //Act & Assert
      await expect(
        service.update(
          mockServerId,
          mockChannel.id,
          updateChannelWithGeneral,
          mockMember,
        ),
      ).rejects.toThrow(
        new ForbiddenException('Cannot rename the "general" channel. '),
      );
      expect(mockPrisma.server.update).not.toHaveBeenCalled();
    });

    it('should re-throw error if prisma update fails', async () => {
      // Arrange
      const prismaError = new Prisma.PrismaClientKnownRequestError('Error', {
        code: 'P2025',
        clientVersion: 'x',
      });
      mockPrisma.server.update.mockRejectedValue(prismaError);

      // Act & Assert
      await expect(
        service.update(
          mockServerId,
          updateChannelId,
          updateChannelDto,
          mockMember,
        ),
      ).rejects.toThrow(prismaError);
    });
  });

  describe('delete', () => {
    const deleteChannelId = 'channel-to-delete-id';

    it('should delete a channel successfully', async () => {
      // Arrange
      const mockUpdatedServer = {
        id: mockServerId,
        name: 'Test Server',
        imageUrl: 'img.url',
        inviteCode: 'some-code',
        profileId: 'some-profile-id',
        createdAt: fixedDate,
        updatedAt: fixedDate,
      };
      mockPrisma.server.update.mockResolvedValue(mockUpdatedServer);

      // Act
      await service.delete(mockServerId, deleteChannelId, mockMember);

      // Assert
      expect(mockPrisma.server.update).toHaveBeenCalledWith({
        where: {
          id: mockServerId,
          members: { some: { id: mockMember.id } },
        },
        data: {
          channels: {
            delete: {
              id: deleteChannelId,
              NOT: { name: 'general' },
            },
          },
        },
      });
    });

    it('should re-throw error if prisma update fails (e.g., trying to delete "general" channel)', async () => {
      // Arrange
      const prismaError = new Prisma.PrismaClientKnownRequestError('Error', {
        code: 'P2025',
        clientVersion: 'x',
      });
      mockPrisma.server.update.mockRejectedValue(prismaError);

      // Act & Assert
      await expect(
        service.delete(mockServerId, deleteChannelId, mockMember),
      ).rejects.toThrow(prismaError);
    });
  });
});
