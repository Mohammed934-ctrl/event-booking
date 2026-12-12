import type { NextFunction, Request, Response } from "express";
import type { RegisterInput } from "../validators/auth.schemas.js";

export type RegisteredUser = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
};

export type AuthRegistrationService = {
  register(input: RegisterInput): Promise<{
    user: RegisteredUser;
    accessToken: string;
  }>;
};

export function createAuthController(authService: AuthRegistrationService) {
  return {
    register: async (
      request: Request<Record<string, never>, unknown, RegisterInput>,
      response: Response<{ user: RegisteredUser }>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const result = await authService.register(request.body);
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
