import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { CalendarModule } from './calendar/calendar.module';
import { McpModule } from '@nestjs-mcp/server';
import { McpResolver } from './mcp/mcp.resolver';

@Module({
  imports: [
    AuthModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    CalendarModule,
    McpModule.forRoot({
      name: 'My Google Calendar MCP Server',
      version: '1.0.0',
      instructions: `You are a helpful assistant for managing a user's Google Calendar.

IMPORTANT: Before using any calendar tool, always call auth_status first.
If the user is not authenticated, call the "authenticate" tool and present the auth URL to the user.
After the user confirms they completed authorization, call auth_status to verify, then proceed with the requested calendar operation.`,
      transports: {
        streamable: { enabled: true },
        sse: { enabled: false },
      },
    }),
  ],
  controllers: [AppController],
  providers: [AppService, McpResolver],
})
export class AppModule {}
