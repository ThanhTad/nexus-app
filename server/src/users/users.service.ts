import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.profile.findMany();
  }

  async findOneByClerkId(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId: userId },
    });

    if (!profile)
      throw new NotFoundException(
        `Profile with Clerk User ID ${userId} not found`,
      );

    return profile;
  }

  async findOneByProfileId(profileId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { id: profileId },
    });

    if (!profile) {
      throw new NotFoundException(`Profile with ID ${profileId} not found.`);
    }

    return profile;
  }
}
