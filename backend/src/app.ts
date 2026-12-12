import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import type { Request, Response } from "express";
import { prisma } from "./db/prisma.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { AuthService } from "./services/auth.service.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(express.json());
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
  }),
);
app.use(cookieParser());

const authService = new AuthService(prisma);
app.use("/api/auth", createAuthRouter(authService));

app.get("/health", (_request: Request, response: Response) => {
  response.json({ status: "ok" });
});

app.use(errorHandler);

export default app;
