# Gather - Event Ticket Booking System

Gather is a full-stack event ticket booking application. Visitors can discover and search upcoming events, register or log in, book tickets, and manage their bookings. Administrators can create, edit, and delete events and add seats.

## Live Application

- Frontend: [event-booking-frontend-gilt.vercel.app](https://event-booking-frontend-gilt.vercel.app/)
- Backend health check: [event-booking-indol-three.vercel.app/health](https://event-booking-indol-three.vercel.app/health)

## Screenshots

### Admin event desk

![Admin event desk showing event creation and event management controls](docs/screenshots/admin-event-desk.png)

## Features

- User registration and login with JWT authentication and bcrypt password hashing.
- Public listing and search of upcoming events by name, venue, category, date range, and ticket-price range.
- Admin-only event creation, partial updates, deletion, and seat additions.
- Generated event codes based on category, event year, and name, with a short suffix to reduce collisions.
- Authenticated ticket booking with seat availability checks and transactional updates to prevent overselling.
- A user's booking list and owner-only cancellation before an event starts.
- Seat restoration when a booking is cancelled; a booking cannot be cancelled twice.
- Responsive React interface with in-app dialogs and toast messages.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router |
| Styling and UI | Tailwind CSS v4, shadcn-style UI components, Lucide icons |
| HTTP client | Axios |
| Backend | Node.js, TypeScript, Express |
| Database | PostgreSQL, Prisma ORM |
| Validation | Zod |
| Authentication | JSON Web Tokens, bcryptjs |
| API testing | Jest, Supertest |
| Local test database | PostgreSQL in Docker |
| Deployment | Vercel, Neon PostgreSQL |

## Architecture

The backend separates HTTP routing, request handling, business rules, and database access:

```text
Client (React)
    |
    | HTTP + JSON, JWT Bearer token
    v
Express routes -> Controllers -> Services -> Prisma -> PostgreSQL
```

The frontend is a Vite single-page application. Its Axios client sends requests to the configured API URL. In local development, Vite proxies `/api` requests to the backend on port `3001`.

## API Overview

All API paths are prefixed with `/api`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a user |
| `POST` | `/auth/login` | Public | Log in and receive an access token |
| `GET` | `/events` | Public | List upcoming events |
| `GET` | `/events/search` | Public | Search and filter upcoming events |
| `POST` | `/events` | Admin | Create an event |
| `PATCH` | `/events/:id` | Admin | Partially update event fields, including available seats |
| `DELETE` | `/events/:id` | Admin | Delete an event when allowed by booking and start-time rules |
| `POST` | `/events/:id/book` | Authenticated | Book tickets |
| `GET` | `/bookings/me` | Authenticated | List the current user's bookings |
| `POST` | `/bookings/:id/cancel` | Booking owner | Cancel a booking before the event starts |

## Data Model

- **User**: name, unique email, password hash, role, and timestamps.
- **Event**: unique event code, name, venue, category, start time, ticket price, available seats, and timestamps.
- **Booking**: user, event, ticket count, total price at booking time, booking time, and `CONFIRMED` or `CANCELLED` status.

## Run Locally

### Prerequisites

- Node.js and npm.
- Docker Desktop for the isolated test database.
- A PostgreSQL database for backend development. The deployed application uses Neon; a local PostgreSQL instance can also be used.

### 1. Get the project

```bash
git clone https://github.com/Mohammed934-ctrl/event-booking.git
cd event-booking
```

### 2. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Set the values in `backend/.env`:

```dotenv
PORT=3001
FRONTEND_URL=http://localhost:5173
DATABASE_URL="your PostgreSQL pooled connection string"
DIRECT_URL="your PostgreSQL direct connection string"
JWT_SECRET="a long random secret"
```

Use your own PostgreSQL connection strings and JWT secret. Keep `.env` private; it is ignored by Git.

Apply the Prisma migrations and start the backend:

```bash
npx prisma migrate dev --config prisma7.config.ts
npm run dev
```

The API runs at `http://localhost:3001`. Check it at `http://localhost:3001/health`.

### 3. Configure and start the frontend

In a second terminal, from the repository root:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:5173`. By default, the frontend uses `/api`, and Vite forwards those requests to `http://localhost:3001`.

### 4. Run the API tests

The tests use a separate PostgreSQL database on port `5433`; they do not use the development or production database.

Start the test database from the repository root:

```bash
docker compose up -d test-db
```

Create `backend/.env.test` with the local test database settings:

```dotenv
DATABASE_URL="postgresql://test:test@localhost:5433/event_booking_test"
DIRECT_URL="postgresql://test:test@localhost:5433/event_booking_test"
```

Apply the migrations to the test database and run Jest:

```bash
cd backend
npx prisma migrate deploy --config prisma.test.config.ts
npm test
```

The test setup checks that both database URLs point to the Docker test database before Jest starts. Do not point `.env.test` at Neon or another shared database.

## Test Report

The backend currently has **45 API tests across five test files**:

| Test file | Cases | Main coverage |
| --- | ---: | --- |
| `auth.test.ts` | 5 | Registration, duplicate email, role protection, validation, and login |
| `events.test.ts` | 9 | Upcoming event listing, search filters, admin event creation, and access control |
| `event-validation.test.ts` | 6 | Required data, category, past date, duplicate code, negative price, and negative seats |
| `event-management.test.ts` | 12 | Admin updates and deletion, access rules, missing events, duplicate codes, and deletion constraints |
| `bookings.test.ts` | 13 | Booking, seat limits, concurrent booking, ownership, cancellation, and seat restoration |

During development, the user reported a full run of **4 suites and 30 tests passing** before the booking test file and later edge cases were added. The additional cases were run incrementally and reported passing; a newer aggregate run has not been recorded here. Run `npm test` using the steps above to capture the current full-suite result. The Red/Green development record is in [TESTING.md](TESTING.md).

## My AI Usage

I used **OpenAI Codex**, an AI coding assistant, during development. I used it to discuss the project structure and API design, create frontend and backend scaffolding, implement and refine application code, draft API tests, investigate errors, and prepare documentation.

I guided the work by choosing the stack and design direction, asking for test-first changes, running the tests and reporting their results, checking API behavior in Postman, and correcting or rejecting changes that did not match the intended behavior. For example, I asked for one failing test to be addressed at a time, avoided duplicating coverage that was already present, and chose `PATCH` for partial event updates. AI suggestions were reviewed against the code, the assessment requirements, and test/API results rather than treated as automatically correct.

AI assistance sped up setup, implementation, and debugging. It also required careful review: suggestions sometimes repeated existing tests or made assumptions that needed correction. I used the test suite and manual API checks to confirm behavior while keeping the design and feature decisions under my direction.

The assessment asks for an AI co-author trailer on commits that used AI assistance. Use the required trailer when creating an AI-assisted commit, for example:

```text
Co-authored-by: OpenAI Codex <AI@users.noreply.github.com>
```

## Deployment

The frontend and backend are deployed as separate Vercel projects. The frontend build needs `VITE_API_URL` set to the backend API base URL:

```text
https://event-booking-indol-three.vercel.app/api
```

The backend's `FRONTEND_URL` must be the frontend origin with no trailing slash:

```text
https://event-booking-frontend-gilt.vercel.app
```

Set environment variables in the corresponding Vercel project and redeploy after changing them. Database URLs and `JWT_SECRET` belong only in the backend environment; never put backend secrets in the frontend project.

## Project Structure

```text
event-booking/
├── backend/
│   ├── prisma/                 # PostgreSQL schema and migrations
│   ├── src/
│   │   ├── config/             # Environment configuration
│   │   ├── controllers/        # HTTP request/response handling
│   │   ├── db/                 # Prisma client
│   │   ├── errors/             # Application errors
│   │   ├── middlewares/        # Auth, role checks, validation, errors
│   │   ├── routes/             # Express API routes
│   │   ├── services/           # Application and business logic
│   │   └── validators/         # Zod request schemas
│   └── tests/                  # Jest and Supertest API tests
├── docs/screenshots/           # Project screenshots
├── frontend/
│   └── src/
│       ├── components/ui/      # Reusable UI components
│       ├── lib/                # Axios client, auth state, helpers
│       └── pages/              # Admin event management
├── TESTING.md                  # Red/Green API test record
└── README.md
```
