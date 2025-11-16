import { PartialType } from '@nestjs/mapped-types';
import { CreateChannelDto } from './create-channel.dto';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { ChannelType } from '@prisma/client';

export class UpdateChannelDto extends PartialType(CreateChannelDto) {
  @IsString()
  @IsOptional()
  @Length(1, 32)
  name?: string;

  @IsEnum(ChannelType)
  @IsOptional()
  type?: ChannelType;
}
