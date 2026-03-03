import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FileTokenStore } from './token-store/file-token.store';
import { TOKEN_STORE } from './token-store/token-store.interface';
import googleAuthConfig from './config/google-auth.config';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule.forFeature(googleAuthConfig)],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      useClass: FileTokenStore,
      provide: TOKEN_STORE,
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
