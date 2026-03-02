import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FileTokenStore } from './token-store/file-token.store';
import { TOKEN_STORE } from './token-store/token-store.interface';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      useClass: FileTokenStore,
      provide: TOKEN_STORE,
    },
  ],
})
export class AuthModule {}
