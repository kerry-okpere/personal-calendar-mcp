import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FileTokenStore } from './token-store/file-token.store';

@Module({
  controllers: [AuthController],
  providers: [AuthService, FileTokenStore],
})
export class AuthModule {}
