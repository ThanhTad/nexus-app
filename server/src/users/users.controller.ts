import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { GetAuth } from 'src/auth/decorators/get-user.decorator';
import type { ClerkClaims } from 'src/types/clerk';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Get('me')
  async getMyProfile(@GetAuth() auth: ClerkClaims) {
    const userId = auth.sub;
    return this.usersService.findOneByClerkId(userId);
  }

  @Get()
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,) {
    const safeLimit = limit > 50 ? 50 : limit;
    const skip = (page - 1) * safeLimit;

    return this.usersService.findAllPaginated(skip, safeLimit);
  }

  @Get(':clerkId')
  async findOne(@Param('clerkId') clerkId: string) {
    return this.usersService.findOneByClerkId(clerkId);
  }
}
