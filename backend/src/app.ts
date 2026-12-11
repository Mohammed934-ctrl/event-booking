import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import type { Request, Response } from "express";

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

app.get("/health", (_request: Request, response: Response) => {
  response.json({ status: "ok" });
});

export default app;
