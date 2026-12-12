import type { PrismaClient } from "../generated/prisma/client.js";
import { AppError } from "../errors/AppError.js";
import type { BookTicketsInput } from "../validators/booking.schemas.js";

export class BookingService {
  constructor(private readonly database: PrismaClient) {}

  async bookTickets(userId: string, eventId: string, input: BookTicketsInput) {
    return this.database.$transaction(async (transaction) => {
      const event = await transaction.event.findUnique({ where: { id: eventId } });

      if (!event) {
        throw new AppError("Event not found", 404);
      }

      if (event.startsAt <= new Date()) {
        throw new AppError("Cannot book tickets for an event that has started", 409);
      }

      if (event.seatsAvailable < input.tickets) {
        throw new AppError("Not enough seats available", 409);
      }

      const seatUpdate = await transaction.event.updateMany({
        where: {
          id: eventId,
          startsAt: { gt: new Date() },
          seatsAvailable: { gte: input.tickets },
        },
        data: { seatsAvailable: { decrement: input.tickets } },
      });

      if (seatUpdate.count !== 1) {
        throw new AppError("Not enough seats available", 409);
      }

      return transaction.booking.create({
        data: {
          userId,
          eventId,
          tickets: input.tickets,
          totalPrice: event.ticketPrice * input.tickets,
        },
      });
    });
  }

  async cancelBooking(userId: string, bookingId: string) {
    return this.database.$transaction(async (transaction) => {
      const booking = await transaction.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }

      if (booking.userId !== userId) {
        throw new AppError("You can only cancel your own bookings", 403);
      }

      if (booking.status === "CANCELLED") {
        throw new AppError("Booking has already been cancelled", 409);
      }

      if (booking.event.startsAt <= new Date()) {
        throw new AppError("Cannot cancel a booking after the event has started", 409);
      }

      const cancellation = await transaction.booking.updateMany({
        where: { id: bookingId, userId, status: "CONFIRMED" },
        data: { status: "CANCELLED" },
      });

      if (cancellation.count !== 1) {
        throw new AppError("Booking has already been cancelled", 409);
      }

      await transaction.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return transaction.booking.findUniqueOrThrow({ where: { id: bookingId } });
    });
  }

  getMyBookings(userId: string) {
    return this.database.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: "desc" },
    });
  }
}
