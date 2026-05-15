import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { ServersService } from './servers.service';
import { CreateServerDto } from './dto/create-server.dto';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { GetUserId } from 'src/auth/decorators/get-user.decorator';
import { ServerMemberGuard } from 'src/auth/guards/server-member.guard';
import { RoleGuard } from 'src/auth/guards/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { MemberRole } from '@prisma/client';
import { RequireServerRole } from 'src/auth/decorators/server-member-role.decorator';

@Controller('servers')
@UseGuards(AuthGuard)
export class ServersController {
  constructor(private readonly serversService: ServersService) { }

  /**
   * Endpoint 1: Tạo Server mới
   * POST /api/servers
   */
  @Post()
  create(
    @Body() createServerDto: CreateServerDto,
    @GetUserId() userId: string,
  ) {
    return this.serversService.create(createServerDto, userId);
  }

  /**
   * Endpoint 2: Lấy danh sách server của người dùng
   * GET /api/servers
   */
  @Get()
  findUserServer(@GetUserId() userId: string) {
    return this.serversService.findUserServer(userId);
  }

  /**
   * Endpoint 3: Tạo invite code mới
   * PATCH /api/servers/:serverId/invite-code
   */
  @Patch(':serverId/invite-code')
  @RequireServerRole(MemberRole.ADMIN, MemberRole.MODERATOR)
  updateInviteCode(
    @Param('serverId') serverId: string,
    @GetUserId() userId: string,
  ) {
    return this.serversService.updateInviteCode(serverId, userId);
  }

  /**
   * Endpoint 4: Tham gia server bằng invite code
   * POST /api/servers/join/:inviteCode
   */
  @Post('join/:inviteCode')
  joinServer(
    @Param('inviteCode') inviteCode: string,
    @GetUserId() userId: string,
  ) {
    return this.serversService.joinServerByInvite(inviteCode, userId);
  }

  /**
   * Endpoint 5: Lấy thông tin chi tiết của một server
   * GET /api/servers/:serverId
   */
  @Get(':serverId')
  @RequireServerRole()
  findOne(@Param('serverId') serverId: string, @GetUserId() userId: string) {
    return this.serversService.findOne(serverId, userId);
  }

  @Delete(':serverId')
  @RequireServerRole(MemberRole.ADMIN, MemberRole.MODERATOR)
  deleteServer(
    @Param('serverId') serverId: string,
    @GetUserId() userId: string,
  ) {
    return this.serversService.delete(serverId, userId);
  }

  @Patch(':serverId')
  @RequireServerRole()
  leaveServer(
    @Param('serverId') serverId: string,
    @GetUserId() userId: string,
  ) {
    return this.serversService.leaveServer(serverId, userId);
  }
}
