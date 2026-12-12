import { z } from "zod";

export const bookTicketsSchema = z.object({
  tickets: z.number().int().min(1),
});

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

export const bookingIdParamsSchema = z.object({
  id: z.uuid(),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
