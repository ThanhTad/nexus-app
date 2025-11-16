import { Test, TestingModule } from '@nestjs/testing';
import { MembersService } from './members.service';
import { DeepMockProxy, mockDeep } from 'jest-mock-extended';
import { PrismaService } from 'src/prisma/prisma.service';
import { Member, MemberRole, Prisma, Profile, Server } from '@prisma/client';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

type ServerWithMembersWithProfiles = Server & {
  members: (Member & {
    profile: Profile;
  })[];
};

describe('MembersService', () => {
  let service: MembersService;
  let mockPrisma: DeepMockProxy<PrismaService>;

  const fixedDate = new Date('2025-10-06T11:29:04.867Z');
  beforeAll(() => {
    jest.useFakeTimers().setSystemTime(fixedDate);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  const mockServerId = 'server-id-1';
  const mockUserId = 'user-clerk-id-1';
  const mockMember: Member & { profile: Profile } = {
    id: 'member-id-1',
    role: MemberRole.ADMIN,
    profileId: 'profile-id-1',
    serverId: mockServerId,
    createdAt: fixedDate,
    updatedAt: fixedDate,
    profile: {
      id: 'profile-id-1',
      userId: mockUserId,
      name: 'Admin User',
      email: 'admin@test.com',
      imageUrl: 'admin.jpg',
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembersService,
        {
          provide: PrismaService,
          useValue: mockDeep<PrismaService>(),
        },
      ],
    }).compile();

    service = module.get<MembersService>(MembersService);
    mockPrisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findMyMemberProfile', () => {
    it('should return the member profile if found', async () => {
      //Arrange
      mockPrisma.member.findFirst.mockResolvedValue(mockMember);

      //Act
      const result = await service.findMyMemberProfile(
        mockServerId,
        mockUserId,
      );

      //Assert
      expect(result).toEqual(mockMember);
      expect(mockPrisma.member.findFirst).toHaveBeenCalledWith({
        where: {
          serverId: mockServerId,
          profile: {
            userId: mockUserId,
          },
        },
        include: {
          profile: true,
        },
      });
    });

    it('should throw NotFoundException if member profile is not found', async () => {
      //Arrange
      mockPrisma.member.findFirst.mockResolvedValue(null);

      //Act && Assert
      await expect(
        service.findMyMemberProfile(mockServerId, 'unknown-user'),
      ).rejects.toThrow(
        new NotFoundException(
          `Member profile not found in server ${mockServerId}.`,
        ),
      );
    });
  });

  describe('changeRole', () => {
    const memberToChangeId = 'guest-member-id-2';
    const initiatorProfileId = 'admin-profile-id-1';
    const newRole = MemberRole.MODERATOR;

    it('should update the member role and return the server', async () => {
      //Arrange
      const mockUpdatedServer: ServerWithMembersWithProfiles = {
        id: mockServerId,
        name: 'Updated Server',
        imageUrl: 'img.url',
        inviteCode: 'some-code',
        profileId: 'some-profile-id',
        createdAt: fixedDate,
        updatedAt: fixedDate,
        members: [],
      };
      mockPrisma.server.update.mockResolvedValue(mockUpdatedServer);

      //Act
      const result = await service.changeRole(
        mockServerId,
        memberToChangeId,
        newRole,
        initiatorProfileId,
      );

      //Assert
      expect(result).toEqual(mockUpdatedServer);
      expect(mockPrisma.server.update).toHaveBeenCalledWith({
        where: {
          id: mockServerId,
          members: {
            some: {
              profileId: initiatorProfileId,
              role: MemberRole.ADMIN,
            },
          },
        },
        data: {
          members: {
            update: {
              where: {
                id: memberToChangeId,
                profileId: {
                  not: initiatorProfileId,
                },
              },
              data: {
                role: newRole,
              },
            },
          },
        },
        include: {
          members: {
            include: {
              profile: true,
            },
            orderBy: { role: 'asc' },
          },
        },
      });
    });

    it('should throw NotFoundException if Prisma returns P2025', async () => {
      //Arrange
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Record to update not found.',
        { code: 'P2025', clientVersion: 'x.x.x' },
      );
      mockPrisma.server.update.mockRejectedValue(prismaError);

      //Act & Assert
      await expect(
        service.changeRole(
          mockServerId,
          memberToChangeId,
          newRole,
          initiatorProfileId,
        ),
      ).rejects.toThrow(
        new NotFoundException(
          'Server not found, or you do not have permission to change this member’s role.',
        ),
      );
    });

    it('should throw ForbiddenException for other Prisma errors', async () => {
      mockPrisma.server.update.mockRejectedValue(
        new Error('Some unexpected error'),
      );

      await expect(
        service.changeRole(
          mockServerId,
          memberToChangeId,
          newRole,
          initiatorProfileId,
        ),
      ).rejects.toThrow(
        new ForbiddenException('You cannot change this member’s role.'),
      );
    });

    describe('kickMember', () => {
      const memberToKickId = 'guest-member-id-2';
      const initiatorProfileId = 'admin-profile-id-1';

      it('should kick a member and return the updated server', async () => {
        //Arrange
        const mockUpdatedServer: ServerWithMembersWithProfiles = {
          id: mockServerId,
          name: 'Updated Server',
          imageUrl: 'img.url',
          inviteCode: 'some-code',
          profileId: 'some-profile-id',
          createdAt: fixedDate,
          updatedAt: fixedDate,
          members: [],
        };
        mockPrisma.server.update.mockResolvedValue(mockUpdatedServer);

        //Act
        const result = await service.kickMember(
          mockServerId,
          memberToKickId,
          initiatorProfileId,
        );

        //Assert
        expect(result).toEqual(mockUpdatedServer);
        expect(mockPrisma.server.update).toHaveBeenCalledWith({
          where: {
            id: mockServerId,
            members: {
              some: {
                profileId: initiatorProfileId,
                role: MemberRole.ADMIN,
              },
            },
          },
          data: {
            members: {
              delete: {
                id: memberToKickId,
                profileId: {
                  not: initiatorProfileId,
                },
              },
            },
          },
          include: {
            members: {
              include: { profile: true },
              orderBy: { role: 'asc' },
            },
          },
        });
      });

      it('should throw NotFoundException if Prisma returns P2025', async () => {
        //Arrange
        const prismaError = new Prisma.PrismaClientKnownRequestError(
          'Record to delete not found.',
          { code: 'P2025', clientVersion: 'x.x.x' },
        );
        mockPrisma.server.update.mockRejectedValue(prismaError);

        //Act & Assert
        await expect(
          service.kickMember(mockServerId, memberToKickId, initiatorProfileId),
        ).rejects.toThrow(
          new NotFoundException(
            'Server not found, or you do not have permission to remove this member.',
          ),
        );
      });

      it('should throw ForbiddenException for other Prisma errors', async () => {
        //Arrange
        mockPrisma.server.update.mockRejectedValue(
          new Error('Some unexpected error'),
        );

        //Act & Assert
        await expect(
          service.kickMember(mockServerId, memberToKickId, initiatorProfileId),
        ).rejects.toThrow(
          new ForbiddenException('You cannot remove this member.'),
        );
      });
    });
  });
});
