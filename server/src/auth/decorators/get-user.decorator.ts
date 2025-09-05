import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import { Profile } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { ClerkClaims } from 'src/types/clerk';

export const GetAuth = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): ClerkClaims => {
    const request = ctx.switchToHttp().getRequest<Request>();
    if (!request.auth) {
      throw new InternalServerErrorException(
        'Auth object not found on request. Is AuthGuard used?',
      );
    }
    return request.auth;
  },
);

export const GetUserId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const claims = req.auth;
    if (!claims?.sub) {
      throw new InternalServerErrorException(
        'User ID (sub) not found in token. Is AuthGuard used?',
      );
    }
    return claims.sub;
  },
);

export const GetProfile = createParamDecorator(
  async (data: unknown, ctx: ExecutionContext): Promise<Profile> => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const userId = req.auth?.sub;
    if (!userId) {
      throw new InternalServerErrorException('User ID not found');
    }

    // Cần inject PrismaService vào đây
    const prisma = new PrismaService(); // Cách đơn giản, cách tốt hơn là dùng custom pipe
    const profile = await prisma.profile.findUnique({ where: { userId } });
    if (!profile) {
      throw new InternalServerErrorException('Profile not found');
    }

    return profile;
  },
);
