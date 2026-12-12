import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { makeBooking, makeEvent, makeUser } from "../helpers/factories.js";
import { createTestToken } from "../helpers/token.js";

describe("Event management API", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("allows an admin to update an event", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const event = makeEvent();
    await prisma.user.create({ data: admin });
    await prisma.event.create({ data: event });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .patch(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Community Concert" });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id: event.id,
      name: "Updated Community Concert",
    });
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      name: "Updated Community Concert",
    });
  });

  it("allows an admin to delete an event", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const event = makeEvent();
    await prisma.user.create({ data: admin });
    await prisma.event.create({ data: event });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(204);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
  });

  it("rejects an update from an authenticated regular user", async () => {
    const user = makeUser({ role: "USER" });
    const event = makeEvent();
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .patch(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Unauthorized Event Change" });

    expect(response.status).toBe(403);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      name: event.name,
    });
  });

  it("rejects deletion by an authenticated regular user", async () => {
    const user = makeUser({ role: "USER" });
    const event = makeEvent();
    await prisma.user.create({ data: user });
    await prisma.event.create({ data: event });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
  });

  it("returns not found when an admin deletes a missing event", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const missingEvent = makeEvent();
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .delete(`/api/events/${missingEvent.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Event not found");
  });

  it("allows an admin to update an event's available seats", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const event = makeEvent({ seatsAvailable: 40 });
    await prisma.user.create({ data: admin });
    await prisma.event.create({ data: event });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .patch(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seatsAvailable: 75 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(75);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      seatsAvailable: 75,
    });
  });

  it("rejects updating an event to an event code already in use", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const eventToUpdate = makeEvent({ eventCode: "EVENT-TO-UPDATE" });
    const existingEvent = makeEvent({ eventCode: "EXISTING-EVENT-CODE" });
    await prisma.user.create({ data: admin });
    await prisma.event.createMany({ data: [eventToUpdate, existingEvent] });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .patch(`/api/events/${eventToUpdate.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ eventCode: existingEvent.eventCode });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Event code already exists");
    expect(await prisma.event.findUnique({ where: { id: eventToUpdate.id } })).toMatchObject({
      eventCode: "EVENT-TO-UPDATE",
    });
  });

  it("rejects an empty event update", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const event = makeEvent();
    await prisma.user.create({ data: admin });
    await prisma.event.create({ data: event });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .patch(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      name: event.name,
      seatsAvailable: event.seatsAvailable,
    });
  });

  it("returns not found when an admin updates a missing event", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const missingEvent = makeEvent();
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .patch(`/api/events/${missingEvent.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Event Name" });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Event not found");
  });

  it("rejects an invalid event ID when an admin updates an event", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .patch("/api/events/not-a-uuid")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Event Name" });

    expect(response.status).toBe(400);
  });

  it("rejects deleting an event that has bookings", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const user = makeUser();
    const event = makeEvent();
    await prisma.user.createMany({ data: [admin, user] });
    await prisma.event.create({ data: event });
    await prisma.booking.create({
      data: makeBooking({ userId: user.id, eventId: event.id }),
    });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Cannot delete an event with existing bookings");
    expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
  });

  it("rejects deleting an event that has already started", async () => {
    const admin = makeUser({ role: "ADMIN" });
    const event = makeEvent({
      startsAt: new Date(Date.now() - 60_000),
    });
    await prisma.user.create({ data: admin });
    await prisma.event.create({ data: event });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Cannot delete an event that has already started");
    expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
  });
});
