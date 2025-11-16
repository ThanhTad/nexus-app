import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Patch,
  Delete,
} from '@nestjs/common';
import { ChannelsService } from './channels.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { AuthGuard } from 'src/auth/guards/auth.guard';
import { ServerMemberGuard } from 'src/auth/guards/server-member.guard';
import { RoleGuard } from 'src/auth/guards/role.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { MemberRole } from '@prisma/client';
import type { Member } from '@prisma/client';
import { GetMember } from 'src/auth/decorators/get-member.decorator';
import { UpdateChannelDto } from './dto/update-channel.dto';

@Controller('servers/:serverId/channels')
@UseGuards(AuthGuard, ServerMemberGuard)
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  /**
   * Endpoint 1: Tạo Channel mới
   * POST /api/servers/:serverId/channels
   * Yêu cầu: Phải là ADMIN hoặc MODERATOR
   */
  @Post()
  @UseGuards(RoleGuard)
  @Roles(MemberRole.ADMIN, MemberRole.MODERATOR)
  create(
    @Param('serverId') serverId: string,
    @Body() createChannelDto: CreateChannelDto,
    @GetMember() member: Member,
  ) {
    return this.channelsService.create(serverId, createChannelDto, member);
  }

  /**
   * Endpoint 2: Lấy danh sách Channel của một Server
   * GET /api/servers/:serverId/channels
   * Yêu cầu: Chỉ cần là thành viên của server (đã được ServerMemberGuard xử lý)
   */
  @Get()
  findAll(@Param('serverId') serverId: string) {
    return this.channelsService.findAllForServer(serverId);
  }

  /**
   * Endpoint mới: Lấy thông tin chi tiết của một channel.
   * GET /api/servers/:serverId/channels/:channelId
   * Yêu cầu: Chỉ cần là thành viên (đã được Guard ở cấp controller xử lý).
   */
  @Get(':channelId')
  findOne(
    @Param('serverId') serverId: string,
    @Param('channelId') channelId: string,
  ) {
    return this.channelsService.findOne(channelId, serverId);
  }

  /**
   * Endpoint: Cập nhật thông tin channel
   * PATCH /api/servers/:serverId/channels/:channelId
   * Yêu cầu: Phải là ADMIN hoặc MODERATOR
   */
  @Patch(':channelId')
  @UseGuards(RoleGuard)
  @Roles(MemberRole.ADMIN, MemberRole.MODERATOR)
  update(
    @Param('serverId') serverId: string,
    @Param('channelId') channelId: string,
    @Body() updateChannelDto: UpdateChannelDto,
    @GetMember() member: Member,
  ) {
    return this.channelsService.update(
      serverId,
      channelId,
      updateChannelDto,
      member,
    );
  }

  /**
   * Endpoint: Xóa channel
   * DELETE /api/servers/:serverId/channels/:channelId
   * Yêu cầu: Phải là ADMIN hoặc MODERATOR
   */
  @Delete(':channelId')
  @UseGuards(RoleGuard)
  @Roles(MemberRole.ADMIN, MemberRole.MODERATOR)
  delete(
    @Param('serverId') serverId: string,
    @Param('channelId') channelId: string,
    @GetMember() member: Member,
  ) {
    return this.channelsService.delete(serverId, channelId, member);
  }
}
