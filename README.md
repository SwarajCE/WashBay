# WashBay

WashBay is a full-stack, multi-center vehicle wash booking platform for customers, center
owners, and platform administrators.

> **Project status:** Core customer, center-owner, and administrator workflows implemented. Local development project; payment integration and browser end-to-end testing are not yet implemented.

## Features

### Customers

- Register and sign in.
- Discover active centers with search, location, service, vehicle, operating-time, and sorting
  filters.
- View center details, services, prices, durations, operating hours, active bays, and reviews.
- Create bookings using database-derived prices and durations.
- View booking history, cancel eligible bookings, and review completed bookings.

### Center owners

- Register and manage owned centers.
- Manage operating days and hours.
- Add, deactivate, and manage wash bays.
- Create services and configure 2W, 3W, and 4W prices/durations.
- View and update owned-center bookings.
- View center booking statistics and trends.

### Administrators

- View platform-wide statistics.
- Manage customer and owner accounts.
- Activate or suspend centers.
- Browse platform-wide bookings.
- View recent activity and top-performing centers.

## Roles

- `CUSTOMER`
- `CENTER_OWNER`
- `ADMIN`

Role checks are enforced in the backend. Frontend route protection improves navigation but is not
the security boundary.

## Technology stack

- Frontend: React 19, Vite, TypeScript, Tailwind CSS, React Router, Axios, React Hook Form, Zod,
  Lucide React.
- Backend: Node.js, Express, TypeScript, Prisma, MySQL, bcrypt, JWT, Zod.
- Testing: Vitest, Supertest, React Testing Library.
- Security: Helmet, strict CORS, authentication rate limiting, centralized error handling.

## Architecture

```text
React/Vite frontend
        |
        | HTTPS JSON + Bearer access token
        v
Express/TypeScript API (/api/v1)
        |
        | Prisma ORM
        v
MySQL relational database
```

The frontend and backend are separate applications. The backend owns authentication, authorization,
validation, pricing, availability, booking conflicts, and status transitions.

## Database diagram

```text
User 1 ----< WashingCenter
User 1 ----< Booking
User 1 ----< Review

WashingCenter 1 ----< OperatingHours
WashingCenter 1 ----< WashBay
WashingCenter 1 ----< Service
WashingCenter 1 ----< Booking

Service 1 ----< ServicePricing
Service 1 ----< Booking
WashBay 1 ----< Booking
Booking 1 ----< BookingStatusHistory
Booking 1 ----1 Review
```

The database uses MySQL enums, foreign keys, unique constraints, and indexes for center discovery,
booking queries, and owner/customer filtering.

## Project structure

```text
washbay/
  frontend/        React/Vite customer, owner, and admin UI
  backend/         Express/Prisma API
  database/        MySQL Docker Compose setup
  docs/            Architecture, security, API, and code-review documentation
  ARCHITECTURE.md  Approved system architecture
```

## Prerequisites

- Node.js 20 or newer.
- npm.
- Docker with Docker Compose, or a compatible local MySQL server (tested with MySQL 9.5).

## Environment setup

### Backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Required backend variables:

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `FRONTEND_URL`
- `AUTH_RATE_LIMIT_WINDOW_MS`
- `AUTH_RATE_LIMIT_MAX`
- `REQUEST_BODY_LIMIT`
- `SEED_PASSWORD`

Use a long random `JWT_SECRET` in deployment. Never commit real secrets.

### Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
```

The frontend uses `VITE_API_URL`, defaulting to `http://localhost:5000/api/v1`.

### MySQL

The development container is in `database/`:

```powershell
cd database
Copy-Item .env.example .env
docker compose --env-file .env -f docker-compose.yml up -d
```

The local connection in `backend/.env.example` is:

```text
mysql://USERNAME:PASSWORD@localhost:3306/washbay
```

## Migrations and seed data

```powershell
cd backend
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
```

`npm run db:setup` applies migrations and seeds development data. The seed is idempotent where
practical and hashes passwords with bcrypt.

Development-only accounts use the `@washbay.dev` domain and the
`SEED_PASSWORD` environment variable. Configure your own password locally.
Never use development seed credentials in production.

## Startup

Start the backend:

```powershell
cd backend
npm run dev
```

Start the frontend:

```powershell
cd frontend
npm run dev
```

The frontend runs at `http://localhost:5173`; the backend runs at `http://localhost:5000`.

## API overview

The API prefix is `/api/v1`.

- Authentication: `/auth/register/customer`, `/auth/register/center-owner`, `/auth/login`,
  `/auth/me`.
- Public discovery: `/public/centers`, `/public/centers/:centerId`,
  `/public/centers/:centerId/services`, `/public/centers/:centerId/reviews`.
- Availability: `/availability`.
- Customer bookings: `/bookings`, `/bookings/:id`, `/bookings/:id/cancel`,
  `/bookings/:id/review`.
- Owner center management: `/centers`, `/centers/:centerId`, `/centers/:centerId/bays`,
  `/centers/:centerId/services`, `/centers/:centerId/operating-hours`.
- Owner dashboards/bookings: `/owner/dashboard`, `/owner/bookings`.
- Admin dashboard and management: `/admin/dashboard`, `/admin/users`, `/admin/centers`,
  `/admin/bookings`.

Authentication uses signed JWT access tokens in `Authorization: Bearer <token>` headers. The
frontend stores this existing secure approach in session storage. HttpOnly cookie auth is not
implemented in the current backend.

## Testing

Backend integration tests require a dedicated MySQL test database:

```powershell
cd backend
$env:DATABASE_URL = 'mysql://USERNAME:PASSWORD@localhost:3306/washbay_test'
npm run test:integration
```
**Important:** Create the washbay_test database and configure the connection using your local MySQL credentials before running integration tests. The integration test command applies Prisma migrations, so use a dedicated test database, never your development or production database.

Frontend component tests:

```powershell
cd frontend
npm run test
```

Quality checks:

### Backend quality checks

```powershell
cd backend
npm run format:check
npm run lint
npm run typecheck
npm run build
```

### Frontend quality checks

```powershell
cd ..\frontend
npm run format:check
npm run lint
npm run typecheck
npm run build
```
## Known limitations

- No payment gateway or collected-revenue reporting.
- No refresh-token rotation or HttpOnly-cookie authentication.
- No browser end-to-end test suite.
- The frontend uses session storage for access-token persistence.
- Price sorting is performed in application memory after matching center records are loaded.
- The owner center-management page is intentionally a compact portfolio UI, not an enterprise
  configuration system.
