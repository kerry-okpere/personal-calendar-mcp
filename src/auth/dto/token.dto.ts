import { IsNotEmpty } from 'class-validator';

export class TokenDto {
  @IsNotEmpty()
  refresh_token: string;

  @IsNotEmpty()
  expiry_date: number;

  @IsNotEmpty()
  access_token: string;

  @IsNotEmpty()
  token_type: string;

  @IsNotEmpty()
  id_token: string;
}
