import { Body, Controller, Post } from '@nestjs/common';
import { TokenDto } from './dto/token.dto';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post()
  async saveToken(@Body() tokenDto: TokenDto) {
    return await this.authService.saveToken(tokenDto);
  }
}
