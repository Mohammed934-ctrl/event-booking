import type { NextFunction, Request, Response } from "express";
import type { LoginInput, RegisterInput } from "../validators/auth.schemas.js";

export type RegisteredUser = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
};

export type AuthResponse = {
  user: RegisteredUser;
  accessToken: string;
};

export type AuthControllerService = {
  register(input: RegisterInput): Promise<AuthResponse>;
  login(input: LoginInput): Promise<AuthResponse>;
};

export function createAuthController(authService: AuthControllerService) {
  return {
    register: async (
      request: Request<Record<string, never>, unknown, RegisterInput>,
      response: Response<AuthResponse>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const result = await authService.register(request.body);
        response.status(201).json(result);
      } catch (error) {
        next(error);
      }
    },
    login: async (
      request: Request<Record<string, never>, unknown, LoginInput>,
      response: Response<AuthResponse>,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const result = await authService.login(request.body);
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
