import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError.js";

export const requireAdmin: RequestHandler = (request, _response, next) => {
  if (request.user?.role !== "ADMIN") {
    next(new AppError("Admin access required", 403));
    return;
  }

  next();
};
