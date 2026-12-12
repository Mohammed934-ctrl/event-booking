import { Router } from "express";
import type { AuthRegistrationService } from "../controllers/auth.controller.js";
import { createAuthController } from "../controllers/auth.controller.js";
import { validateBody } from "../middlewares/validate.js";
import { registerSchema } from "../validators/auth.schemas.js";

export function createAuthRouter(authService: AuthRegistrationService): Router {
  const router = Router();
  const controller = createAuthController(authService);

  router.post("/register", validateBody(registerSchema), controller.register);

  return router;
}
