import {
  Injectable,
  InternalServerErrorException,
  PipeTransform,
} from '@nestjs/common';
import { Profile } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ProfilePipe implements PipeTransform<string, Promise<Profile>> {
  constructor(private readonly prisma: PrismaService) {}

  async transform(userId: string): Promise<Profile> {
    if (!userId) {
      throw new InternalServerErrorException(
        'User ID not found in request context',
      );
    }
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) {
      throw new InternalServerErrorException(
        'Profile  not found for the given ID',
      );
    }

    return profile;
  }
}
