import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

export class SendDirectMessageWsDto {
  @IsString()
  @IsNotEmpty({ message: 'Content cannot be empty' })
  @MaxLength(2000, { message: 'Message content is too long (max 2000 chars)' })
  content!: string;

  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'Invalid file URL' })
  fileUrl?: string;

  @IsString()
  @IsNotEmpty()
  conversationId!: string;

  @IsOptional()
  @IsString()
  replyToId?: string;
}
