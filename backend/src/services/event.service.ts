import type { Prisma, PrismaClient } from "../generated/prisma/client.js";
import type { SearchEventsInput } from "../validators/event.schemas.js";
import type { CreateEventInput } from "../validators/event.schemas.js";
import type { UpdateEventInput } from "../validators/event.schemas.js";
import { AppError } from "../errors/AppError.js";

export class EventService {
  constructor(private readonly database: PrismaClient) {}

  listUpcoming() {
    return this.database.event.findMany({
      where: { startsAt: { gt: new Date() } },
      orderBy: { startsAt: "asc" },
    });
  }

  search(query: SearchEventsInput) {
    const startConditions: Prisma.EventWhereInput[] = [
      { startsAt: { gt: new Date() } },
    ];
    if (query.from) startConditions.push({ startsAt: { gte: query.from } });
    if (query.to) startConditions.push({ startsAt: { lte: query.to } });

    const ticketPrice = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };

    return this.database.event.findMany({
      where: {
        AND: startConditions,
        ...(query.name
          ? { name: { contains: query.name, mode: "insensitive" as const } }
          : {}),
        ...(query.venue
          ? { venue: { contains: query.venue, mode: "insensitive" as const } }
          : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(Object.keys(ticketPrice).length > 0 ? { ticketPrice } : {}),
      },
      orderBy: { startsAt: "asc" },
    });
  }

  async create(input: CreateEventInput) {
    try {
      return await this.database.event.create({ data: input });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new AppError("Event code already exists", 409);
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateEventInput) {
    const data: Prisma.EventUpdateInput = {};
    if (input.eventCode !== undefined) data.eventCode = input.eventCode;
    if (input.name !== undefined) data.name = input.name;
    if (input.venue !== undefined) data.venue = input.venue;
    if (input.category !== undefined) data.category = input.category;
    if (input.startsAt !== undefined) data.startsAt = input.startsAt;
    if (input.ticketPrice !== undefined) data.ticketPrice = input.ticketPrice;
    if (input.seatsAvailable !== undefined) data.seatsAvailable = input.seatsAvailable;

    try {
      return await this.database.event.update({
        where: { id },
        data,
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2025"
      ) {
        throw new AppError("Event not found", 404);
      }
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new AppError("Event code already exists", 409);
      }
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const event = await this.database.event.findUnique({
        where: { id },
        select: { startsAt: true },
      });

      if (!event) {
        throw new AppError("Event not found", 404);
      }

      if (event.startsAt <= new Date()) {
        throw new AppError("Cannot delete an event that has already started", 409);
      }

      await this.database.event.delete({ where: { id } });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2025"
      ) {
        throw new AppError("Event not found", 404);
      }
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2003"
      ) {
        throw new AppError("Cannot delete an event with existing bookings", 409);
      }
      throw error;
    }
  }
}
