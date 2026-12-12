import { Router } from "express";
import type { UpcomingEventService } from "../controllers/event.controller.js";
import { createEventController } from "../controllers/event.controller.js";
import { validateBody, validateParams, validateQuery } from "../middlewares/validate.js";
import { searchEventsSchema } from "../validators/event.schemas.js";
import { createEventSchema } from "../validators/event.schemas.js";
import { eventIdParamsSchema, updateEventSchema } from "../validators/event.schemas.js";
import { authenticate } from "../middlewares/auth.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";

export function createEventRouter(eventService: UpcomingEventService): Router {
  const router = Router();
  const controller = createEventController(eventService);

  router.get("/", controller.listUpcoming);
  router.get("/search", validateQuery(searchEventsSchema), controller.search);
  router.post(
    "/",
    authenticate,
    requireAdmin,
    validateBody(createEventSchema),
    controller.create,
  );
  router.patch(
    "/:id",
    authenticate,
    requireAdmin,
    validateParams(eventIdParamsSchema),
    validateBody(updateEventSchema),
    controller.update,
  );
  router.delete(
    "/:id",
    authenticate,
    requireAdmin,
    validateParams(eventIdParamsSchema),
    controller.delete,
  );

  return router;
}
