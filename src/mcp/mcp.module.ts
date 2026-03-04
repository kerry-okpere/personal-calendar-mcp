import { Module } from '@nestjs/common';
import { McpResolver } from './mcp.resolver';
import { McpModule as NestMcpModule } from '@nestjs-mcp/server';
import { CalendarModule } from 'src/calendar/calendar.module';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [NestMcpModule.forFeature(), CalendarModule, AuthModule],
  providers: [McpResolver],
})
export class McpModule {}
