import type { NextFunction, Request, Response } from "express";
import type { SearchEventsInput } from "../validators/event.schemas.js";
import type { CreateEventInput } from "../validators/event.schemas.js";
import type { UpdateEventInput } from "../validators/event.schemas.js";

export type UpcomingEventService = {
  listUpcoming(): Promise<unknown[]>;
  search(query: SearchEventsInput): Promise<unknown[]>;
  create(input: CreateEventInput): Promise<unknown>;
  update(id: string, input: UpdateEventInput): Promise<unknown>;
  delete(id: string): Promise<void>;
};

export function createEventController(eventService: UpcomingEventService) {
  return {
    update: async (
      request: Request<{ id: string }, unknown, UpdateEventInput>,
      response: Response<{ event: unknown }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const event = await eventService.update(request.params.id, request.body);
        response.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    },
    delete: async (
      request: Request<{ id: string }>,
      response: Response,
      next: NextFunction,
    ): Promise<void> => {
      try {
        await eventService.delete(request.params.id);
        response.status(204).send();
      } catch (error) {
        next(error);
      }
    },
    create: async (
      request: Request<Record<string, never>, unknown, CreateEventInput>,
      response: Response<{ event: unknown }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const event = await eventService.create(request.body);
        response.status(201).json({ event });
      } catch (error) {
        next(error);
      }
    },
    listUpcoming: async (
      _request: Request,
      response: Response<{ events: unknown[] }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const events = await eventService.listUpcoming();
        response.status(200).json({ events });
      } catch (error) {
        next(error);
      }
    },
    search: async (
      _request: Request,
      response: Response<{ events: unknown[] }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const query = response.locals.validatedQuery as SearchEventsInput;
        const events = await eventService.search(query);
        response.status(200).json({ events });
      } catch (error) {
        next(error);
      }
    },
  };
}
