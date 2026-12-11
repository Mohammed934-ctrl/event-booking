import { prisma } from "./prisma.js";

try {
  await prisma.$connect();
  console.log("Connected to PostgreSQL");
} catch (error) {
  console.error("Database connection failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}