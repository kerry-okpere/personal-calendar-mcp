import { Injectable, Logger } from '@nestjs/common';
import { google } from 'googleapis';
import { AuthService } from 'src/auth/auth.service';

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
}
