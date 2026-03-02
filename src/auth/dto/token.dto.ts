import { IsNotEmpty } from 'class-validator';

export class TokenDto {
  @IsNotEmpty()
  refresh_token: string;

  @IsNotEmpty()
  expires_in: number;

  @IsNotEmpty()
  access_token: string;

  @IsNotEmpty()
  token_type: string;

  @IsNotEmpty()
  id_token: string;
}
