import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { Resolver, Tool } from '@nestjs-mcp/server';
import { CalendarService } from 'src/calendar/calendar.service';

@Resolver('calendar')
export class McpResolver {
  constructor(private readonly calendarService: CalendarService) {}

  @Tool({
    name: 'get_primary_calendar',
    paramsSchema: {},
    description:
      'Retrieves information about the user’s primary calendar, including its ID, summary, time zone, and access role. This tool is useful for confirming that the MCP can successfully access the calendar and for obtaining necessary details for future calendar operations.',
    // TODO: implement rate limiting and authentication guards in MCP module
    annotations: {
      requiresAuth: true,
      rateLimit: '10/minute',
      deprecated: false,
    },
  })
  async getPrimaryCalendar(): Promise<CallToolResult> {
    const calendarInfo = await this.calendarService.getPrimaryCalendar();

    return {
      content: [{ type: 'text', text: 'Here’s your result...' }],
      structuredContent: {
        calendarId: calendarInfo.id,
        summary: calendarInfo.summary,
        timeZone: calendarInfo.timeZone,
        accessRole: calendarInfo.accessRole,
      },
    };
  }
}
