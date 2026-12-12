import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { PrismaClient } from "../generated/prisma/client.js";
import type { RegisteredUser } from "../controllers/auth.controller.js";
import { AppError } from "../errors/AppError.js";
import type { RegisterInput } from "../validators/auth.schemas.js";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export class AuthService {
  constructor(private readonly database: PrismaClient) {}

  async register(input: RegisterInput): Promise<{
    user: RegisteredUser;
    accessToken: string;
  }> {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not set");
    }

    const existingUser = await this.database.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existingUser) {
      throw new AppError("Email already registered", 409);
    }

    const password = await bcrypt.hash(input.password, 12);
    let user;
    try {
      user = await this.database.user.create({
        data: {
          name: input.name,
          email: input.email,
          password,
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new AppError("Email already registered", 409);
      }
      throw error;
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      accessToken: jwt.sign(
        { email: user.email, role: user.role },
        jwtSecret,
        { subject: user.id, expiresIn: "1h" },
      ),
    };
  }
}
