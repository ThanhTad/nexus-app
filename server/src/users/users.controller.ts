import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { GetAuth } from 'src/auth/decorators/get-user.decorator';
import type { ClerkClaims } from 'src/types/clerk';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMyProfile(@GetAuth() auth: ClerkClaims) {
    const userId = auth.sub;
    return this.usersService.findOneByClerkId(userId);
  }

  @Get()
  async findAll() {
    return this.usersService.findAll();
  }

  @Get(':clerkId')
  async findOne(@Param('clerkId') clerkId: string) {
    // Lấy clerkId từ URL và tìm profile
    return this.usersService.findOneByClerkId(clerkId);
  }
}
