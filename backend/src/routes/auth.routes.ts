import { Router } from "express";
import type { AuthControllerService } from "../controllers/auth.controller.js";
import { createAuthController } from "../controllers/auth.controller.js";
import { validateBody } from "../middlewares/validate.js";
import { loginSchema, registerSchema } from "../validators/auth.schemas.js";

export function createAuthRouter(authService: AuthControllerService): Router {
  const router = Router();
  const controller = createAuthController(authService);

  router.post("/register", validateBody(registerSchema), controller.register);
  router.post("/login", validateBody(loginSchema), controller.login);

  return router;
}
