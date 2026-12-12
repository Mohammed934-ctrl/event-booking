import jwt from "jsonwebtoken";
import type { UserRole } from "../../src/generated/prisma/enums.js";

const TEST_JWT_SECRET = process.env.JWT_SECRET ?? "event-booking-test-secret";

export function createTestToken(
  userId: string,
  role: UserRole = "USER",
): string {
  return jwt.sign({ sub: userId, role }, TEST_JWT_SECRET, {
    expiresIn: "15m",
  });
}
