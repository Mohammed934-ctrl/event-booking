import { z } from "zod";
import { EventCategory } from "../generated/prisma/enums.js";

const eventFields = {
  eventCode: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(200),
  venue: z.string().trim().min(1).max(200),
  category: z.enum(EventCategory),
  startsAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  ticketPrice: z.number().int().positive(),
  seatsAvailable: z.number().int().nonnegative(),
};

export const createEventSchema = z.object(eventFields).refine(
  (event) => event.startsAt > new Date(),
  {
    path: ["startsAt"],
    message: "Event start date must be in the future",
  },
);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((event) => Object.keys(event).length > 0, {
    message: "At least one event field must be provided",
  });

const optionalNonNegativeInteger = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .optional();

export const searchEventsSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.enum(EventCategory).optional(),
  from: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
  to: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
  minPrice: optionalNonNegativeInteger,
  maxPrice: optionalNonNegativeInteger,
});

export const eventIdParamsSchema = z.object({
  id: z.uuid(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
