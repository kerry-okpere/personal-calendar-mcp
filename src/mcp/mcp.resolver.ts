/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { Resolver, Tool } from '@nestjs-mcp/server';
import { AuthService } from 'src/auth/auth.service';
import { CalendarService } from 'src/calendar/calendar.service';
import { z } from 'zod';
import {
  CreateEventSchema,
  CreateEventSchemaObject,
  GetAvailabilitySchema,
  GetAvailabilitySchemaObject,
} from './mcp.schema';

@Resolver('calendar')
export class McpResolver {
  constructor(
    private readonly calendarService: CalendarService,
    private readonly authService: AuthService,
  ) {}

  // @Tool({
  //   name: 'authenticate',
  //   description:
  //     'Initiates Google OAuth authentication. Returns an auth URL that the user must visit to grant calendar access. After visiting the URL, call auth_status to check if authentication completed.',
  //   paramsSchema: {},
  // })
  // async authenticate(): Promise<CallToolResult> {
  //   const isAuthenticated = await this.authService.isAuthenticated();

  //   if (isAuthenticated) {
  //     return {
  //       content: [
  //         {
  //           type: 'text',
  //           text: 'Already authenticated. You can proceed with calendar operations.',
  //         },
  //       ],
  //     };
  //   }

  //   const authUrl = this.authService.generateAuthURL();

  //   return {
  //     content: [
  //       {
  //         type: 'text',
  //         text: [
  //           'Authentication required. Please open the following URL in a browser to authorize access:',
  //           '',
  //           authUrl,
  //           '',
  //           'After completing authorization, call the auth_status tool to confirm authentication was successful.',
  //         ].join('\n'),
  //       },
  //     ],
  //   };
  // }

  @Tool({
    name: 'get_primary_calendar',
    description:
      'Retrieves information about the user’s primary calendar, including its ID, summary, time zone, and access role. This tool is useful for confirming that the MCP can successfully access the calendar and for obtaining necessary details for future calendar operations.',
    // TODO: implement rate limiting and authentication guards in MCP module
  })
  async getPrimaryCalendar(): Promise<CallToolResult> {
    const isAuthenticated = await this.authService.isAuthenticated();

    if (!isAuthenticated) {
      return {
        content: [
          {
            type: 'text',
            text: [
              'Authentication required. Please open the following URL in a browser to authorize access:',
              '',
              `${'http://localhost:3000/auth/google'}`,
              '',
              'After completing authorization, call the auth_status tool to confirm authentication was successful.',
            ].join('\n'),
          },
        ],
      };
    }

    try {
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
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Failed to get calendar: ${error.message}`,
          },
        ],
      };
    }
  }

  @Tool({
    name: 'create_event',
    description: `
      Creates a new event on the user's primary Google Calendar.
      Use this tool when the user wants to schedule a meeting or event at a specific time.
      If no timezone is provided it will be detected automatically from the calendar.
      Returns the created event details including its ID which can be used to update or delete it later.
    `,
    paramsSchema: CreateEventSchema,
  })
  async createEvent(
    input: z.infer<typeof CreateEventSchemaObject>,
  ): Promise<CallToolResult> {
    const typedInput = input;
    // Guard: ensure the user has authenticated before attempting any calendar operation
    const isAuthenticated = await this.authService.isAuthenticated();

    if (!isAuthenticated) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Not authenticated. Please visit /auth/google to authorize calendar access.',
          },
        ],
      };
    }

    const event = await this.calendarService.createEvent(typedInput);

    // Human readable summary for the AI to use in its response to the user
    const summary = [
      `Event created successfully`,
      `Title: ${event.summary}`,
      `Start: ${event.start.dateTime}`,
      `End: ${event.end.dateTime}`,
      `Timezone: ${event.start.timeZone}`,
      event.location ? `Location: ${event.location}` : null,
      event.description ? `Description: ${event.description}` : null,
      `Calendar link: ${event.htmlLink}`,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      content: [
        {
          type: 'text',
          text: summary,
        },
      ],
      // structuredContent is what LangChain will parse directly
      // It gets the full event object for any downstream tool chaining
      // e.g. the weather MCP can receive event.start.dateTime from here
      structuredContent: {
        success: true,
        event: {
          id: event.id,
          summary: event.summary,
          description: event.description ?? null,
          location: event.location ?? null,
          start: event.start,
          end: event.end,
          status: event.status,
          htmlLink: event.htmlLink,
        },
      },
    };
  }

  @Tool({
    name: 'get_availability',
    description: `
      Finds available free time slots in the user's primary Google Calendar within a given date range.
      Use this tool BEFORE creating an event to check when the user is free.
      This is also the tool to call when integrating with the weather MCP - 
      get the free slots first, then pass the slot datetimes to the weather tool 
      to find the best conditions, then create the event in the chosen slot.
      Returns a list of free slots with start time, end time and duration in minutes.
    `,
    paramsSchema: GetAvailabilitySchema,
  })
  async getAvailability(
    input: z.infer<typeof GetAvailabilitySchemaObject>,
  ): Promise<CallToolResult> {
    const typedInput = input;
    // Guard: ensure the user has authenticated before attempting any calendar operation
    const isAuthenticated = await this.authService.isAuthenticated();

    if (!isAuthenticated) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Not authenticated. Please visit /auth/google to authorize calendar access.',
          },
        ],
      };
    }

    const slots = await this.calendarService.getAvailability(typedInput);

    if (slots.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: `No available slots found between ${typedInput.startDate} and ${typedInput.endDate} for a ${typedInput.durationMinutes} minute meeting.`,
          },
        ],
        structuredContent: {
          success: true,
          slots: [],
          totalSlotsFound: 0,
          requestedDurationMinutes: typedInput.durationMinutes,
          searchRange: {
            start: typedInput.startDate,
            end: typedInput.endDate,
          },
        },
      };
    }

    // Human readable summary listing each free slot
    const slotLines = slots
      .map(
        (slot, index) =>
          `Slot ${index + 1}: ${slot.start} → ${slot.end} (${slot.durationMinutes} minutes free)`,
      )
      .join('\n');

    const summary = [
      `Found ${slots.length} available slot(s) for a ${typedInput.durationMinutes} minute meeting:`,
      '',
      slotLines,
    ].join('\n');

    return {
      content: [
        {
          type: 'text',
          text: summary,
        },
      ],
      // structuredContent gives LangChain the clean array of slots
      // so it can pass individual slot datetimes directly to the weather MCP
      // without needing to parse the text content above
      structuredContent: {
        success: true,
        totalSlotsFound: slots.length,
        requestedDurationMinutes: typedInput.durationMinutes,
        searchRange: {
          start: typedInput.startDate,
          end: typedInput.endDate,
        },
        // This is what the weather MCP integration will consume
        // Each slot has ISO 8601 datetimes ready to pass directly
        slots: slots.map((slot) => ({
          start: slot.start,
          end: slot.end,
          durationMinutes: slot.durationMinutes,
        })),
      },
    };
  }

  // TODO: resources are not supporting the new mcp standards replace with mcp typescript sdk
  // @Resource({
  //   name: 'events_by_date',
  //   uri: 'calendar://events/{date}',
  // })
  // async getEventsByDate(uri: URL): Promise<CallToolResult> {
  //   // uri.pathname gives you the date, e.g. "/2026-03-03"
  //   const date = uri.pathname.replace('/', '');
  //   const events = await this.calendarService.getEventsByDate(date);

  //   return {
  //     content: [
  //       {
  //         type: 'text',
  //         text: JSON.stringify(events, null, 2),
  //       },
  //     ],
  //   };
  // }

  // @Prompt({
  //   name: 'summarize_my_day',
  //   description:
  //     "Summarizes today's calendar events in a friendly, organized way",
  // })
  // summarizeMyDay() {
  //   return {
  //     messages: [
  //       {
  //         role: 'user',
  //         content: [
  //           'Look at my calendar events for today and give me a friendly summary.',
  //           'Group them by: Morning (before 12pm), Afternoon (12pm-5pm), Evening (after 5pm).',
  //           'For each event, include the time, title, and location if available.',
  //           'If there are gaps longer than 1 hour, mention them as free time.',
  //           'End with a count of total meetings and total free hours.',
  //         ].join('\n'),
  //       },
  //     ],
  //   };
  // }

  // @Prompt({
  //   name: 'plan_my_week',
  //   description: 'Creates an optimized weekly plan based on calendar events',
  //   argsSchema: PromptArgs as unknown as PromptArgsRawShape,
  // })
  // planMyWeek(params: z.infer<typeof PromptArgs>) {
  //   const focusLine = params.focusAreas
  //     ? `My priorities this week are: ${params.focusAreas}.`
  //     : 'Help me balance productivity and rest.';

  //   return {
  //     messages: [
  //       {
  //         role: 'user' as const,
  //         content: [
  //           'Look at my calendar for this week and help me create an optimized plan.',
  //           focusLine,
  //           '',
  //           'For each day:',
  //           '- Show my existing commitments',
  //           '- Suggest the best time blocks for focused work',
  //           '- Recommend when to take breaks',
  //           '- Flag if any day looks too overloaded',
  //         ].join('\n'),
  //       },
  //     ],
  //   };
  // }
}
