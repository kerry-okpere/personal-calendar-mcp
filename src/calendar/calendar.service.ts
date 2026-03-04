import { Injectable, Logger } from '@nestjs/common';
import { google } from 'googleapis';
import { AuthService } from 'src/auth/auth.service';
import {
  CalendarEvent,
  CreateEventInput,
  FreeSlot,
  GetAvailabilityInput,
  ListEventsInput,
} from './calendar.interface';

const PRIMARY_CALENDAR = 'primary';

@Injectable()
export class CalendarService {
  private readonly logger = new Logger(CalendarService.name);

  constructor(private readonly authService: AuthService) {}

  async getCalendarClient() {
    const auth = await this.authService.getAuthenticatedClient();

    if (!auth) {
      this.logger.warn(
        'Attempted to get calendar client without authentication',
      );
      throw new Error(
        'Not authenticated - please authenticate with /auth/google',
      );
    }

    return google.calendar({
      version: 'v3',
      auth,
    });
  }

  async getPrimaryCalendar() {
    const calendar = await this.getCalendarClient();

    const response = await calendar.calendars.get({
      calendarId: PRIMARY_CALENDAR,
    });

    return {
      id: response.data.id ?? PRIMARY_CALENDAR,
      summary: response.data.summary ?? 'Primary Calendar',
      timeZone: response.data.timeZone ?? 'UTC',
      accessRole: response.data.etag ?? 'owner',
    };
  }

  async getCalendarTimezone(): Promise<string> {
    const info = await this.getPrimaryCalendar();
    return info.timeZone;
  }

  async listEvents(input: ListEventsInput): Promise<CalendarEvent[]> {
    const calendar = await this.getCalendarClient();

    this.logger.log(
      `Listing events from ${input.startDate} to ${input.endDate}`,
    );

    const response = await calendar.events.list({
      calendarId: PRIMARY_CALENDAR,
      timeMin: input.startDate,
      timeMax: input.endDate,
      maxResults: input.maxResults ?? 50,
      singleEvents: true, // Expand recurring events into individual instances
      orderBy: 'startTime', // Return events in chronological order
    });

    const events = response.data.items ?? [];

    // Map Google's verbose response shape to our cleaner CalendarEvent type
    return events.map((event) => ({
      id: event.id ?? '',
      summary: event.summary ?? 'No title',
      description: event.description ?? undefined,
      location: event.location ?? undefined,
      start: {
        dateTime: event.start?.dateTime ?? undefined,
        date: event.start?.date ?? undefined,
        timeZone: event.start?.timeZone ?? undefined,
      },
      end: {
        dateTime: event.end?.dateTime ?? undefined,
        date: event.end?.date ?? undefined,
        timeZone: event.end?.timeZone ?? undefined,
      },
      status: event.status ?? 'confirmed',
      htmlLink: event.htmlLink ?? '',
    }));
  }

  async createEvent(input: CreateEventInput): Promise<CalendarEvent> {
    const calendar = await this.getCalendarClient();

    // If no timezone provided, detect from the calendar itself
    const timeZone = input.timeZone ?? (await this.getCalendarTimezone());

    this.logger.log(
      `Creating event: ${input.summary} at ${input.startDateTime}`,
    );

    const response = await calendar.events.insert({
      calendarId: PRIMARY_CALENDAR,
      requestBody: {
        summary: input.summary,
        description: input.description,
        location: input.location,
        start: {
          dateTime: input.startDateTime,
          timeZone,
        },
        end: {
          dateTime: input.endDateTime,
          timeZone,
        },
        // Map email strings to the shape Google expects
        attendees: input.attendees?.map((email) => ({ email })),
      },
    });

    return {
      id: response.data.id ?? '',
      summary: response.data.summary ?? '',
      description: response.data.description ?? undefined,
      location: response.data.location ?? undefined,
      start: {
        dateTime: response.data.start?.dateTime ?? undefined,
        timeZone: response.data.start?.timeZone ?? undefined,
      },
      end: {
        dateTime: response.data.end?.dateTime ?? undefined,
        timeZone: response.data.end?.timeZone ?? undefined,
      },
      status: response.data.status ?? 'confirmed',
      htmlLink: response.data.htmlLink ?? '',
    };
  }
  // Delete an event by ID
  // Used when replacing an event entirely with a new one
  async deleteEvent(eventId: string): Promise<void> {
    const calendar = await this.getCalendarClient();

    this.logger.log(`Deleting event: ${eventId}`);

    await calendar.events.delete({
      calendarId: PRIMARY_CALENDAR,
      eventId,
    });
  }

  // Find available free slots in a given date range
  // This is the core scheduling intelligence method
  // The AI calls this to find when meetings can be booked
  // It also feeds into the weather MCP integration -
  // the AI can get free slots then ask the weather MCP which slot has best conditions
  async getAvailability(input: GetAvailabilityInput): Promise<FreeSlot[]> {
    // Get all existing events in the range
    const events = await this.listEvents({
      startDate: input.startDate,
      endDate: input.endDate,
    });

    const workStart = input.workingHoursStart ?? '09:00';
    const workEnd = input.workingHoursEnd ?? '17:00';

    const freeSlots: FreeSlot[] = [];

    // Walk through each day in the range and find gaps between events
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);

    const current = new Date(start);

    while (current < end) {
      // Build working hours boundaries for this day using calendar timezone
      const dayStart = new Date(
        `${current.toISOString().split('T')[0]}T${workStart}:00`,
      );
      const dayEnd = new Date(
        `${current.toISOString().split('T')[0]}T${workEnd}:00`,
      );

      // Get events that fall on this specific day
      const dayEvents = events
        .filter((event) => {
          const eventStart = new Date(
            event.start.dateTime ?? event.start.date ?? '',
          );
          return eventStart >= dayStart && eventStart < dayEnd;
        })
        // Sort by start time so we can walk through them in order
        .sort((a, b) => {
          const aStart = new Date(a.start.dateTime ?? a.start.date ?? '');
          const bStart = new Date(b.start.dateTime ?? b.start.date ?? '');
          return aStart.getTime() - bStart.getTime();
        });

      // Track where the last event ended so we know where the next gap starts
      let lastEnd = dayStart;

      for (const event of dayEvents) {
        const eventStart = new Date(
          event.start.dateTime ?? event.start.date ?? '',
        );
        const eventEnd = new Date(event.end.dateTime ?? event.end.date ?? '');

        // The gap between where we are and the next event starts
        const gapMinutes = (eventStart.getTime() - lastEnd.getTime()) / 60000;

        // Only include the gap if it fits the requested meeting duration
        if (gapMinutes >= input.durationMinutes) {
          freeSlots.push({
            start: lastEnd.toISOString(),
            end: eventStart.toISOString(),
            durationMinutes: Math.floor(gapMinutes),
          });
        }

        lastEnd = eventEnd;
      }

      // Check if there is time left after the last event until end of working day
      const remainingMinutes = (dayEnd.getTime() - lastEnd.getTime()) / 60000;
      if (remainingMinutes >= input.durationMinutes) {
        freeSlots.push({
          start: lastEnd.toISOString(),
          end: dayEnd.toISOString(),
          durationMinutes: Math.floor(remainingMinutes),
        });
      }

      // Move to next day
      current.setDate(current.getDate() + 1);
    }

    this.logger.log(`Found ${freeSlots.length} available slots`);

    return freeSlots;
  }
}
