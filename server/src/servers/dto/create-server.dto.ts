import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class CreateServerDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsNotEmpty()
  @IsUrl()
  imageUrl!: string;
}
