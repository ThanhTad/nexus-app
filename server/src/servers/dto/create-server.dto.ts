import { IsNotEmpty, IsString, IsUrl, Length, MaxLength } from 'class-validator';

export class CreateServerDto {
  @IsNotEmpty()
  @IsString()
  @Length(1, 100, { message: 'Server name must be between 1 and 100 characters' })
  name!: string;

  @IsNotEmpty()
  @IsUrl()
  @MaxLength(2048, { message: 'Image URL is too long (maximum is 2048 characters)' })
  imageUrl!: string;
}
