import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { makeBooking, makeEvent, makeUser } from "../helpers/factories.js";
import { createTestToken } from "../helpers/token.js";

describe("POST /api/events/:id/book", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("books tickets, stores the total price, and reduces available seats", async () => {
    const user = makeUser();
    const event = makeEvent({ ticketPrice: 2500, seatsAvailable: 5 });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);

    const booking = await prisma.booking.findFirst({
      where: { userId: user.id, eventId: event.id },
    });
    expect(booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 5000,
      status: "CONFIRMED",
    });

    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(3);
  });

  it("prevents overselling when concurrent users book the remaining seats", async () => {
    const firstUser = makeUser();
    const secondUser = makeUser();
    const event = makeEvent({ seatsAvailable: 10 });
    await prisma.user.createMany({ data: [firstUser, secondUser] });
    await prisma.event.create({ data: event });

    const [firstResponse, secondResponse] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", `Bearer ${createTestToken(firstUser.id, "USER")}`)
        .send({ tickets: 5 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", `Bearer ${createTestToken(secondUser.id, "USER")}`)
        .send({ tickets: 6 }),
    ]);

    expect([firstResponse.status, secondResponse.status].sort()).toEqual([201, 409]);

    const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
    expect(bookings).toHaveLength(1);
    const ticketsBooked = bookings.reduce((total, booking) => total + booking.tickets, 0);
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(ticketsBooked).toBeLessThanOrEqual(10);
    expect((savedEvent?.seatsAvailable ?? 0) + ticketsBooked).toBe(10);
  });

  it("rejects booking more tickets than available without changing seats", async () => {
    const user = makeUser();
    const event = makeEvent({ seatsAvailable: 1 });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Not enough seats available");
    expect(await prisma.booking.count({ where: { userId: user.id, eventId: event.id } })).toBe(0);

    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(1);
  });

  it("rejects booking an event that has already started", async () => {
    const user = makeUser();
    const event = makeEvent({
      startsAt: new Date(Date.now() - 60_000),
      seatsAvailable: 5,
    });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Cannot book tickets for an event that has started");
    expect(await prisma.booking.count({ where: { userId: user.id, eventId: event.id } })).toBe(0);

    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(5);
  });

  it("rejects a ticket count below one without changing seats", async () => {
    const user = makeUser();
    const event = makeEvent({ seatsAvailable: 5 });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 0 });

    expect(response.status).toBe(400);
    expect(await prisma.booking.count({ where: { userId: user.id, eventId: event.id } })).toBe(0);
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(5);
  });

  it("rejects a fractional ticket count without changing seats", async () => {
    const user = makeUser();
    const event = makeEvent({ seatsAvailable: 5 });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1.5 });

    expect(response.status).toBe(400);
    expect(await prisma.booking.count({ where: { userId: user.id, eventId: event.id } })).toBe(0);
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(5);
  });

  it("returns not found when booking a missing event", async () => {
    const user = makeUser();
    const missingEvent = makeEvent();
    await prisma.user.create({ data: user });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/events/${missingEvent.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Event not found");
    expect(await prisma.booking.count({ where: { userId: user.id } })).toBe(0);
  });

});

describe("POST /api/bookings/:id/cancel", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("allows a user to cancel their booking and restores the event seats", async () => {
    const user = makeUser();
    const event = makeEvent({ seatsAvailable: 3 });
    const booking = makeBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: event.ticketPrice * 2,
    });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    await prisma.booking.create({ data: booking });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    const savedBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });
    expect(savedBooking?.status).toBe("CANCELLED");

    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(5);
  });

  it("rejects cancelling the same booking twice without restoring seats twice", async () => {
    const user = makeUser();
    const event = makeEvent({ seatsAvailable: 3 });
    const booking = makeBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: event.ticketPrice * 2,
    });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    await prisma.booking.create({ data: booking });
    const token = createTestToken(user.id, "USER");

    const firstResponse = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
    expect(firstResponse.status).toBe(200);

    const secondResponse = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error).toBe("Booking has already been cancelled");
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(5);
  });

  it("restores seats only once when cancellation requests arrive concurrently", async () => {
    const user = makeUser();
    const event = makeEvent({ seatsAvailable: 3 });
    const booking = makeBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: event.ticketPrice * 2,
    });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    await prisma.booking.create({ data: booking });
    const token = createTestToken(user.id, "USER");

    const responses = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", `Bearer ${token}`),
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set("Authorization", `Bearer ${token}`),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(5);
  });

  it("prevents a user from cancelling another user's booking", async () => {
    const owner = makeUser();
    const otherUser = makeUser();
    const event = makeEvent({ seatsAvailable: 3 });
    const booking = makeBooking({
      userId: owner.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: event.ticketPrice * 2,
    });
    await prisma.user.createMany({ data: [owner, otherUser] });
    await prisma.event.create({ data: event });
    await prisma.booking.create({ data: booking });
    const token = createTestToken(otherUser.id, "USER");

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("You can only cancel your own bookings");
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toMatchObject({
      status: "CONFIRMED",
    });
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(3);
  });

  it("does not allow cancellation after the event has started", async () => {
    const user = makeUser();
    const event = makeEvent({
      startsAt: new Date(Date.now() - 60_000),
      seatsAvailable: 3,
    });
    const booking = makeBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: event.ticketPrice * 2,
    });
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    await prisma.booking.create({ data: booking });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Cannot cancel a booking after the event has started");
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toMatchObject({
      status: "CONFIRMED",
    });
    const savedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(savedEvent?.seatsAvailable).toBe(3);
  });

});

describe("GET /api/bookings/me", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("returns only the authenticated user's bookings", async () => {
    const user = makeUser();
    const otherUser = makeUser();
    const event = makeEvent();
    await prisma.user.createMany({ data: [user, otherUser] });
    await prisma.event.create({ data: event });
    const ownBooking = makeBooking({ userId: user.id, eventId: event.id });
    const otherBooking = makeBooking({ userId: otherUser.id, eventId: event.id });
    await prisma.booking.createMany({ data: [ownBooking, otherBooking] });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({
      id: ownBooking.id,
      userId: user.id,
      eventId: event.id,
    });
  });
});
