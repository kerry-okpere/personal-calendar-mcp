import { z } from 'zod';

// Schema for create_event tool
// Every field the AI can pass when creating an event
export const CreateEventSchema = {
  summary: z.string().min(1).describe('The title of the event'),

  description: z
    .string()
    .optional()
    .describe('Optional description or agenda for the event'),

  location: z
    .string()
    .optional()
    .describe('Optional physical or virtual location of the event'),

  startDateTime: z
    .string()
    .describe('Start time in ISO 8601 format e.g. 2026-03-04T10:00:00'),

  endDateTime: z
    .string()
    .describe('End time in ISO 8601 format e.g. 2026-03-04T11:00:00'),

  timeZone: z
    .string()
    .optional()
    .describe(
      'IANA timezone string e.g. Europe/London. If not provided it will be detected from the calendar',
    ),

  attendees: z
    .array(z.string().email())
    .optional()
    .describe('Optional list of attendee email addresses to invite'),
};

// Schema for get_availability tool
// The AI passes a date range and desired meeting duration
// and gets back a list of free slots
export const GetAvailabilitySchema = {
  startDate: z
    .string()
    .describe(
      'Start of the date range to check in ISO 8601 format e.g. 2026-03-04T00:00:00',
    ),

  endDate: z
    .string()
    .describe(
      'End of the date range to check in ISO 8601 format e.g. 2026-03-07T23:59:59',
    ),

  durationMinutes: z
    .number()
    .min(15)
    .describe('How long the meeting needs to be in minutes e.g. 60'),

  workingHoursStart: z
    .string()
    .optional()
    .describe(
      'Start of working day in HH:mm format e.g. 09:00. Defaults to 09:00',
    ),

  workingHoursEnd: z
    .string()
    .optional()
    .describe(
      'End of working day in HH:mm format e.g. 17:00. Defaults to 17:00',
    ),
};

// z.object() wrappers used only for z.infer — NOT passed to paramsSchema
export const CreateEventSchemaObject = z.object(CreateEventSchema);
export const GetAvailabilitySchemaObject = z.object(GetAvailabilitySchema);

// Inferred TypeScript types from the schemas
// These are what your resolver methods receive as typed inputs
export type CreateEventInput = z.infer<typeof CreateEventSchemaObject>;
export type GetAvailabilityInput = z.infer<typeof GetAvailabilitySchemaObject>;
