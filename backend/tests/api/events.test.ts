import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { makeEvent } from "../helpers/factories.js";
import { makeUser } from "../helpers/factories.js";
import { createTestToken } from "../helpers/token.js";

describe("Events API", () => {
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

  it("returns only upcoming events ordered by start time", async () => {
    const soonEvent = makeEvent({
      eventCode: "UPCOMING-SOON",
      startsAt: new Date(Date.now() + 86_400_000),
    });
    const laterEvent = makeEvent({
      eventCode: "UPCOMING-LATER",
      startsAt: new Date(Date.now() + 172_800_000),
    });
    const pastEvent = makeEvent({
      eventCode: "PAST-EVENT",
      startsAt: new Date(Date.now() - 86_400_000),
    });

    await prisma.event.createMany({
      data: [laterEvent, pastEvent, soonEvent],
    });

    const response = await request(app).get("/api/events");

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      expect.objectContaining({ id: soonEvent.id, eventCode: soonEvent.eventCode }),
      expect.objectContaining({ id: laterEvent.id, eventCode: laterEvent.eventCode }),
    ]);
  });

  it("searches upcoming events by name", async () => {
    const jazzEvent = makeEvent({
      eventCode: "JAZZ-NIGHT",
      name: "Friday Jazz Night",
    });
    const theatreEvent = makeEvent({
      eventCode: "THEATRE-PLAY",
      name: "Evening Theatre Play",
    });
    await prisma.event.createMany({ data: [jazzEvent, theatreEvent] });

    const response = await request(app)
      .get("/api/events/search")
      .query({ name: "jazz" });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      expect.objectContaining({ id: jazzEvent.id, eventCode: jazzEvent.eventCode }),
    ]);
  });

  it("searches upcoming events by category", async () => {
    const concertEvent = makeEvent({
      eventCode: "CONCERT-CATEGORY",
      category: "CONCERT",
    });
    const sportsEvent = makeEvent({
      eventCode: "SPORTS-CATEGORY",
      category: "SPORTS",
    });
    await prisma.event.createMany({ data: [concertEvent, sportsEvent] });

    const response = await request(app)
      .get("/api/events/search")
      .query({ category: "CONCERT" });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      expect.objectContaining({
        id: concertEvent.id,
        eventCode: concertEvent.eventCode,
      }),
    ]);
  });

  it("searches upcoming events by venue", async () => {
    const matchingEvent = makeEvent({
      eventCode: "CENTRAL-HALL-EVENT",
      venue: "Central Hall",
    });
    const otherEvent = makeEvent({
      eventCode: "RIVERSIDE-EVENT",
      venue: "Riverside Arena",
    });
    await prisma.event.createMany({ data: [matchingEvent, otherEvent] });

    const response = await request(app)
      .get("/api/events/search")
      .query({ venue: "central" });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      expect.objectContaining({
        id: matchingEvent.id,
        eventCode: matchingEvent.eventCode,
      }),
    ]);
  });

  it("searches upcoming events within a date range", async () => {
    const from = new Date(Date.now() + 2 * 86_400_000);
    const to = new Date(Date.now() + 4 * 86_400_000);
    const matchingEvent = makeEvent({
      eventCode: "DATE-RANGE-MATCH",
      startsAt: new Date(Date.now() + 3 * 86_400_000),
    });
    const earlierEvent = makeEvent({
      eventCode: "DATE-RANGE-EARLY",
      startsAt: new Date(Date.now() + 86_400_000),
    });
    const laterEvent = makeEvent({
      eventCode: "DATE-RANGE-LATE",
      startsAt: new Date(Date.now() + 5 * 86_400_000),
    });
    await prisma.event.createMany({ data: [matchingEvent, earlierEvent, laterEvent] });

    const response = await request(app)
      .get("/api/events/search")
      .query({ from: from.toISOString(), to: to.toISOString() });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      expect.objectContaining({
        id: matchingEvent.id,
        eventCode: matchingEvent.eventCode,
      }),
    ]);
  });

  it("searches upcoming events within a ticket price range", async () => {
    const lowPriceEvent = makeEvent({
      eventCode: "PRICE-RANGE-LOW",
      ticketPrice: 1500,
    });
    const matchingEvent = makeEvent({
      eventCode: "PRICE-RANGE-MATCH",
      ticketPrice: 2500,
    });
    const highPriceEvent = makeEvent({
      eventCode: "PRICE-RANGE-HIGH",
      ticketPrice: 3500,
    });
    await prisma.event.createMany({ data: [lowPriceEvent, matchingEvent, highPriceEvent] });

    const response = await request(app)
      .get("/api/events/search")
      .query({ minPrice: 2000, maxPrice: 3000 });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([
      expect.objectContaining({
        id: matchingEvent.id,
        eventCode: matchingEvent.eventCode,
      }),
    ]);
  });

  it("allows an authenticated admin to create an event", async () => {
    // Create an admin account for the authorization check.
    const admin = makeUser({ role: "ADMIN" });
    await prisma.user.create({ data: admin });
    const token = createTestToken(admin.id, "ADMIN");

    // Submit valid event details as the admin.
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "ADMIN-CREATED-EVENT",
        name: "Community Concert",
        venue: "Central Hall",
        category: "CONCERT",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      eventCode: "ADMIN-CREATED-EVENT",
      name: "Community Concert",
      seatsAvailable: 120,
    });
    expect(await prisma.event.findUnique({
      where: { eventCode: "ADMIN-CREATED-EVENT" },
    })).not.toBeNull();
  });

  it("rejects event creation by an authenticated regular user", async () => {
    // Create a regular account and use its token for the admin-only endpoint.
    const user = makeUser({ role: "USER" });
    await prisma.user.create({ data: user });
    const token = createTestToken(user.id, "USER");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "USER-CREATED-EVENT",
        name: "Community Concert",
        venue: "Central Hall",
        category: "CONCERT",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("Admin access required");
    expect(await prisma.event.findUnique({
      where: { eventCode: "USER-CREATED-EVENT" },
    })).toBeNull();
  });

  it("rejects event creation without an authentication token", async () => {
    const response = await request(app)
      .post("/api/events")
      .send({
        eventCode: "UNAUTHENTICATED-EVENT",
        name: "Community Concert",
        venue: "Central Hall",
        category: "CONCERT",
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: 2500,
        seatsAvailable: 120,
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Authentication required");
    expect(await prisma.event.findUnique({
      where: { eventCode: "UNAUTHENTICATED-EVENT" },
    })).toBeNull();
  });

});
