import { ChannelType } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsString, NotEquals } from 'class-validator';

export class CreateChannelDto {
  @IsNotEmpty()
  @IsString()
  @NotEquals('general', { message: 'Channel name cannot be "general"' })
  name!: string;

  @IsNotEmpty()
  @IsEnum(ChannelType)
  type!: ChannelType;
}
