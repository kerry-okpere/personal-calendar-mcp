import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import googleAuthConfig from './auth/config/google-auth.config';

@Module({
  imports: [AuthModule, ConfigModule.forFeature(googleAuthConfig)],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
