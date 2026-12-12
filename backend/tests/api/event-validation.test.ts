import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { makeUser } from "../helpers/factories.js";
import { createTestToken } from "../helpers/token.js";

describe("POST /api/events validation", () => {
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

  it("rejects creating an event with a past start date", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "PAST-START-DATE",
        name: "Past Event",
        venue: "Central Hall",
        category: "CONCERT",
        startsAt: new Date(Date.now() - 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(400);
    expect(await prisma.event.findUnique({
      where: { eventCode: "PAST-START-DATE" },
    })).toBeNull();
  });

  it("rejects event creation when a required field is missing", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "MISSING-VENUE",
        name: "Community Concert",
        // venue is required but omitted to check request validation.
        category: "CONCERT",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(400);
    expect(await prisma.event.findUnique({
      where: { eventCode: "MISSING-VENUE" },
    })).toBeNull();
  });

  it("rejects event creation with an invalid category", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "INVALID-CATEGORY",
        name: "Community Concert",
        venue: "Central Hall",
        category: "FOOD_FESTIVAL",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(400);
    expect(await prisma.event.findUnique({
      where: { eventCode: "INVALID-CATEGORY" },
    })).toBeNull();
  });

  it("rejects duplicate event codes", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");
    const eventDetails = {
      eventCode: "DUPLICATE-EVENT-CODE",
      name: "Community Concert",
      venue: "Central Hall",
      category: "CONCERT",
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      ticketPrice: 2500,
      seatsAvailable: 120,
    };

    const firstResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(eventDetails);
    expect(firstResponse.status).toBe(201);

    const duplicateResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(eventDetails);

    expect(duplicateResponse.status).toBe(409);
    expect(await prisma.event.findUnique({
      where: { eventCode: "DUPLICATE-EVENT-CODE" },
    })).not.toBeNull();
  });

  it("rejects event creation with a negative ticket price", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "NEGATIVE-TICKET-PRICE",
        name: "Community Concert",
        venue: "Central Hall",
        category: "CONCERT",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: -1,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(400);
    expect(await prisma.event.findUnique({
      where: { eventCode: "NEGATIVE-TICKET-PRICE" },
    })).toBeNull();
  });

  it("rejects event creation with negative available seats", async () => {
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "NEGATIVE-SEATS-AVAILABLE",
        name: "Community Concert",
        venue: "Central Hall",
        category: "CONCERT",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: -1,
      });

    expect(response.status).toBe(400);
    expect(await prisma.event.findUnique({
      where: { eventCode: "NEGATIVE-SEATS-AVAILABLE" },
    })).toBeNull();
  });
});
