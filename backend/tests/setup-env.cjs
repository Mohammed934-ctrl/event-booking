const dotenv = require("dotenv");


// This guard makes Jest stop instead of accidentally connecting to Neon.
dotenv.config({ path: ".env.test", override: true });

for (const key of ["DATABASE_URL", "DIRECT_URL"]) {
  const value = process.env[key];

  if (!value) {
    throw new Error(`${key} is missing from .env.test`);
  }

  const url = new URL(value);

  if (
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    url.port !== "5433" ||
    url.pathname !== "/event_booking_test"
  ) {
    throw new Error(`${key} must point to the Docker test database`);
  }
}