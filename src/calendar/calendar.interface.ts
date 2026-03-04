export interface CalendarEvent {
  id: string;
  summary: string; // Title of the event
  description?: string;
  location?: string;
  start: EventDateTime;
  end: EventDateTime;
  status: string; // confirmed | tentative | cancelled
  htmlLink: string; // Link to event in Google Calendar
}

// Google uses this shape for both start and end times
// dateTime is used for timed events, date is used for all-day events
export interface EventDateTime {
  dateTime?: string; // ISO 8601 e.g. 2026-03-03T10:00:00+01:00
  date?: string; // For all day events e.g. 2026-03-03
  timeZone?: string; // e.g. Europe/London
}

export interface ListEventsInput {
  startDate: string; // ISO 8601 date or dateTime
  endDate: string; // ISO 8601 date or dateTime
  maxResults?: number; // Defaults to 50
}

// Input shape for creating a new event
export interface CreateEventInput {
  summary: string;
  description?: string;
  location?: string;
  startDateTime: string; // ISO 8601
  endDateTime: string; // ISO 8601
  timeZone?: string; // Must match calendar timezone
  attendees?: string[]; // List of email addresses
}

// Input shape for listing events in a range
export interface ListEventsInput {
  startDate: string; // ISO 8601 date or dateTime
  endDate: string; // ISO 8601 date or dateTime
  maxResults?: number; // Defaults to 50
}

// A free time slot the AI can use for scheduling
export interface FreeSlot {
  start: string; // ISO 8601
  end: string; // ISO 8601
  durationMinutes: number; // How long the slot is
}

// Input for finding available slots
export interface GetAvailabilityInput {
  startDate: string; // Start of the range to check
  endDate: string; // End of the range to check
  durationMinutes: number; // How long the meeting needs to be
  workingHoursStart?: string; // e.g. '09:00' - defaults to 09:00
  workingHoursEnd?: string; // e.g. '17:00' - defaults to 17:00
}

// What the calendar service returns about the calendar itself
export interface CalendarInfo {
  id: string;
  summary: string;
  timeZone: string; // e.g. Europe/London - this is what we use
  accessRole: string;
}
