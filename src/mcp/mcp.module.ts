import { Module } from '@nestjs/common';
import { McpResolver } from './mcp.resolver';
import { McpModule as NestMcpModule } from '@nestjs-mcp/server';

@Module({
  imports: [NestMcpModule.forFeature()],
  providers: [McpResolver],
})
export class McpModule {}
