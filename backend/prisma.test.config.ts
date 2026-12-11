import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

dotenv.config({ path: ".env.test", override: true });

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("DIRECT_URL is missing from .env.test");
}

const testDatabaseUrl = new URL(directUrl);

if (
  !["localhost", "127.0.0.1"].includes(testDatabaseUrl.hostname) ||
  testDatabaseUrl.port !== "5433" ||
  testDatabaseUrl.pathname !== "/event_booking_test"
) {
  throw new Error(
    "Prisma test config must point to the Docker database at localhost:5433/event_booking_test",
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: directUrl,
  },
});
