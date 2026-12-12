import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { PrismaClient } from "../generated/prisma/client.js";
import type { RegisteredUser } from "../controllers/auth.controller.js";
import { AppError } from "../errors/AppError.js";
import type { LoginInput, RegisterInput } from "../validators/auth.schemas.js";

type AuthResponse = {
  user: RegisteredUser;
  accessToken: string;
};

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

  async register(input: RegisterInput): Promise<AuthResponse> {
    const jwtSecret = this.getJwtSecret();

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
      accessToken: this.createAccessToken(user, jwtSecret),
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const jwtSecret = this.getJwtSecret();
    const user = await this.database.user.findUnique({
      where: { email: input.email },
    });

    if (!user || !(await bcrypt.compare(input.password, user.password))) {
      throw new AppError("Invalid email or password", 401);
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      accessToken: this.createAccessToken(user, jwtSecret),
    };
  }

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error("JWT_SECRET is not set");
    }
    return secret;
  }

  private createAccessToken(
    user: { id: string; email: string; role: "USER" | "ADMIN" },
    secret: string,
  ): string {
    return jwt.sign(
      { email: user.email, role: user.role },
      secret,
      { subject: user.id, expiresIn: "1h" },
    );
  }
}
