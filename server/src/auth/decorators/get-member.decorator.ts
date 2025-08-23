import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import { Member } from '@prisma/client';
import { Request } from 'express';

export const GetMember = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Member => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const member = request.member;

    if (!member) {
      throw new InternalServerErrorException(
        'Member object not found on request. Is ServerMemberGuard used?',
      );
    }
    return member;
  },
);
