import { randomUUID } from "node:crypto";
import type { Booking, Event, User } from "../../src/generated/prisma/client.js";

export function makeUser(overrides: Partial<User> = {}): User {
  const now = new Date();

  return {
    id: randomUUID(),
    name: "Test User",
    email: `user-${randomUUID()}@example.com`,
    password: "test-only-password-hash",
    role: "USER",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function makeEvent(overrides: Partial<Event> = {}): Event {
  const now = new Date();

  return {
    id: randomUUID(),
    eventCode: `TEST-${randomUUID()}`,
    name: "Test Event",
    venue: "Test Venue",
    category: "CONCERT",
    startsAt: new Date(Date.now() + 86_400_000),
    ticketPrice: 2500,
    seatsAvailable: 100,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function makeBooking(
  overrides: Partial<Booking> = {},
): Booking {
  return {
    id: randomUUID(),
    userId: randomUUID(),
    eventId: randomUUID(),
    tickets: 2,
    totalPrice: 5000,
    bookedAt: new Date(),
    status: "CONFIRMED",
    ...overrides,
  };
}
