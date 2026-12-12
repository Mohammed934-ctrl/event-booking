import { Router } from "express";
import type { BookingControllerService } from "../controllers/booking.controller.js";
import { createBookingController } from "../controllers/booking.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validateBody, validateParams } from "../middlewares/validate.js";
import { bookTicketsSchema, bookingIdParamsSchema } from "../validators/booking.schemas.js";
import { eventIdParamsSchema } from "../validators/event.schemas.js";

export function createBookingRouter(bookingService: BookingControllerService): Router {
  const router = Router();
  const controller = createBookingController(bookingService);

  router.post(
    "/events/:id/book",
    authenticate,
    validateParams(eventIdParamsSchema),
    validateBody(bookTicketsSchema),
    controller.bookTickets,
  );
  router.post(
    "/bookings/:id/cancel",
    authenticate,
    validateParams(bookingIdParamsSchema),
    controller.cancelBooking,
  );
  router.get("/bookings/me", authenticate, controller.getMyBookings);

  return router;
}
