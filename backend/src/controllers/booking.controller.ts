import type { NextFunction, Request, Response } from "express";
import type { BookTicketsInput } from "../validators/booking.schemas.js";

export type BookingControllerService = {
  bookTickets(userId: string, eventId: string, input: BookTicketsInput): Promise<unknown>;
  cancelBooking(userId: string, bookingId: string): Promise<unknown>;
  getMyBookings(userId: string): Promise<unknown[]>;
};

export function createBookingController(bookingService: BookingControllerService) {
  return {
    bookTickets: async (
      request: Request<{ id: string }, unknown, BookTicketsInput>,
      response: Response<{ booking: unknown }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const booking = await bookingService.bookTickets(
          request.user!.id,
          request.params.id,
          request.body,
        );
        response.status(201).json({ booking });
      } catch (error) {
        next(error);
      }
    },
    cancelBooking: async (
      request: Request<{ id: string }>,
      response: Response<{ booking: unknown }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const booking = await bookingService.cancelBooking(
          request.user!.id,
          request.params.id,
        );
        response.status(200).json({ booking });
      } catch (error) {
        next(error);
      }
    },
    getMyBookings: async (
      request: Request,
      response: Response<{ bookings: unknown[] }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const bookings = await bookingService.getMyBookings(request.user!.id);
        response.status(200).json({ bookings });
      } catch (error) {
        next(error);
      }
    },
  };
}
