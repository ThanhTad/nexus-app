import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { GetProfile, GetUserId } from 'src/auth/decorators/get-user.decorator';
import * as client from '@prisma/client';
import { ProfilePipe } from 'src/auth/pipes/profile.pipe';

@Controller('servers/:serverId/members')
@UseGuards(AuthGuard)
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  /**
   * Endpoint để lấy thông tin thành viên của chính người dùng đang đăng nhập
   * trong một server cụ thể.
   * Route: GET /api/servers/:serverId/members/me
   */
  @Get('me')
  findMyMemberProfile(
    @Param('serverId') serverId: string,
    @GetUserId() userId: string,
  ) {
    return this.membersService.findMyMemberProfile(serverId, userId);
  }

  @Patch(':memberId')
  changeRole(
    @Param('serverId') serverId: string,
    @Param('memberId') memberId: string,
    @Query('role') role: client.MemberRole,
    @GetProfile(ProfilePipe) profile: client.Profile,
  ) {
    return this.membersService.changeRole(serverId, memberId, role, profile.id);
  }

  @Delete(':memberId')
  kickMember(
    @Param('serverId') serverId: string,
    @Param('memberId') memberId: string,
    @GetProfile(ProfilePipe) profile: client.Profile,
  ) {
    return this.membersService.kickMember(serverId, memberId, profile.id);
  }
}
