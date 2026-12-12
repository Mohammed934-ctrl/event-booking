import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/db/prisma.js";
import { makeUser } from "../helpers/factories.js";

const validRegistration = {
  name: "Asha Rao",
  email: "asha.rao@example.com",
  password: "SecurePass123",
};

describe("POST /api/auth/register", () => {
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

  it("creates a user and stores a bcrypt password hash", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(validRegistration);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: validRegistration.name,
      email: validRegistration.email,
      role: "USER",
    });
    
    expect(response.body.user.id).toEqual(expect.any(String));
    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.accessToken).toEqual(expect.any(String));

    const tokenPayload = jwt.verify(
      response.body.accessToken,
      process.env.JWT_SECRET!,
    ) as jwt.JwtPayload;
    expect(tokenPayload.sub).toBe(response.body.user.id);
    expect(tokenPayload.email).toBe(validRegistration.email);
    expect(tokenPayload.role).toBe("USER");

    const savedUser = await prisma.user.findUnique({
      where: { email: validRegistration.email },
    });

    expect(savedUser).not.toBeNull();
    expect(savedUser?.password).not.toBe(validRegistration.password);
    expect(await bcrypt.compare(validRegistration.password, savedUser!.password)).toBe(true);
  });


  it("returns 409 when email already exists", async () => {
    // First registration
    await request(app)
      .post("/api/auth/register")
      .send(validRegistration);

    // Attempt duplicate registration
    const response = await request(app)
      .post("/api/auth/register")
      .send(validRegistration);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("Email already registered");
  });

  it("does not allow a registrant to assign themselves the admin role", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ ...validRegistration, role: "ADMIN" });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("USER");

    const savedUser = await prisma.user.findUnique({
      where: { email: validRegistration.email },
    });
    expect(savedUser?.role).toBe("USER");
  });

  it("handles empty records and invalid email and password format", async () => {
    // Test missing name
    const missingName = await request(app)
      .post("/api/auth/register")
      .send({
        email: "test@example.com",
        password: "SecurePass123",
      });
    expect(missingName.status).toBe(400);

    // Test missing email
    const missingEmail = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        password: "SecurePass123",
      });
    expect(missingEmail.status).toBe(400);

    // Test missing password
    const missingPassword = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
      });
    expect(missingPassword.status).toBe(400);

    // Test invalid email format
    const invalidEmail = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "not-an-email",
        password: "SecurePass123",
      });
    expect(invalidEmail.status).toBe(400);

    // Test password too short
    const shortPassword = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "123",
      });
    expect(shortPassword.status).toBe(400);

    // Test empty strings
    const emptyStrings = await request(app)
      .post("/api/auth/register")
      .send({
        name: "",
        email: "",
        password: "",
      });
    expect(emptyStrings.status).toBe(400);
  });
});







/// *************************************             Testing for login        *******************************************      ///////
describe("POST /api/auth/login", () => {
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

  it("returns the user and a valid access token for correct credentials", async () => {
    const passwordHash = await bcrypt.hash(validRegistration.password, 12);
    const savedUser = makeUser({
      email: validRegistration.email,
      password: passwordHash,
    });
    await prisma.user.create({ data: savedUser });

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: validRegistration.email,
        password: validRegistration.password,
      });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      id: savedUser.id,
      email: validRegistration.email,
      role: "USER",
    });
    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.accessToken).toEqual(expect.any(String));

    const tokenPayload = jwt.verify(
      response.body.accessToken,
      process.env.JWT_SECRET!,
    ) as jwt.JwtPayload;
    expect(tokenPayload.sub).toBe(savedUser.id);
    expect(tokenPayload.email).toBe(validRegistration.email);
    expect(tokenPayload.role).toBe("USER");
  });
});
 









