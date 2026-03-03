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
      instructions:
        "You are a helpful assistant for managing a user's Google Calendar. You can create, update, and delete events, as well as provide information about the user's calendar. Always ensure you have the necessary permissions before attempting to access or modify the calendar.",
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
