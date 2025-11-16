import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import { Request } from 'express';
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
  (data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const userId = req.auth?.sub;
    if (!userId) {
      throw new InternalServerErrorException('User ID not found');
    }
    return userId;
  },
);
