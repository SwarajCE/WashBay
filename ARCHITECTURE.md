# WashBay Technical Architecture

## 1. Scope and goals

WashBay is a multi-center vehicle wash booking platform for:

- Customers who discover centers, choose services, and manage bookings.
- Center owners who manage their own centers, bays, services, pricing, and bookings.
- Platform administrators who approve centers and manage the platform.

The architecture is intentionally modular and monolithic. It separates frontend and backend applications but does not introduce microservices, message queues, or distributed infrastructure. This keeps the project practical for a student portfolio while still demonstrating clean boundaries and transactional correctness.

### Technology decisions

- Frontend: React, Vite, TypeScript, Tailwind CSS, React Router, Axios, React Hook Form, Zod.
- Backend: Node.js, Express.js, TypeScript, Prisma, MySQL, JWT, bcrypt, Zod.
- Testing: Vitest, Supertest, React Testing Library.
- Package management: npm or pnpm, selected once at project setup.
- API style: REST/JSON.
- Deployment shape: one frontend static application and one backend Node.js service.

## 2. System overview

```text
React/Vite frontend
        |
        | HTTPS JSON API
        v
Express/TypeScript backend
        |
        | Prisma
        v
MySQL database
```

The frontend is responsible for user experience, client-side validation, route protection, and displaying API errors. It does not enforce security by itself.

The backend is the source of truth for authentication, authorization, pricing, operating hours, availability, booking conflicts, and status transitions. The backend validates every request and performs all critical operations in database transactions.

## 3. Frontend architecture

### 3.1 Route groups

Use React Router route groups so protected pages cannot be reached by unauthorized roles.

- Public:
  - Home and platform information.
  - Center search and center details.
  - Login and registration.
- Customer:
  - Customer dashboard.
  - Profile and password management.
  - Vehicle management.
  - Booking flow.
  - Booking history and booking details.
- Center owner:
  - Owner dashboard.
  - Center registration and center management.
  - Bay management.
  - Service and vehicle-category pricing management.
  - Operating hours and closures.
  - Booking and status management.
- Admin:
  - Platform dashboard.
  - Center approval and suspension.
  - User and role management.
  - Audit log review.

The router should guard routes based on the authenticated user's role. A route guard is UX only; the backend remains authoritative.

### 3.2 Frontend folder structure

```text
frontend/
  src/
    app/
      router.tsx
      providers.tsx
    api/
      client.ts
      auth.ts
      centers.ts
      bookings.ts
      ...
    features/
      auth/
      centers/
      vehicles/
      bookings/
      owner/
      admin/
    components/
      layout/
      forms/
      feedback/
      ui/
    hooks/
    lib/
      validation/
      formatters/
      errors/
    types/
    config/
    test/
```

Each feature owns its pages, components, Zod schemas, and API hooks. Shared UI and utilities remain in `components`, `hooks`, and `lib`.

### 3.3 State management

- Use React Context for authentication state and the current user.
- Use local component state for forms and transient UI.
- Use custom hooks for server data and mutations.
- Keep server data in hook/component state rather than duplicating it in global state.
- Use one shared Axios client with:
  - Base URL configuration.
  - Access-token attachment.
  - Automatic refresh on a 401 when a refresh token exists.
  - Central response error normalization.
  - No sensitive token logging.

If server-state caching becomes difficult, TanStack Query can be added later. It is not required for the initial portfolio implementation.

### 3.4 Forms and validation

- React Hook Form manages form state.
- Zod schemas validate form input.
- The same domain rules should be mirrored in backend Zod schemas, but frontend validation is never trusted as security.
- Reuse form components for date, time, category, and price fields.
- Show field-level errors and a single API error message for request failures.
- Disable submit buttons while a mutation is in progress to prevent accidental duplicate submissions.

### 3.5 Key frontend flows

1. Customer registers and logs in.
2. Customer creates or selects a vehicle.
3. Customer searches active centers.
4. Customer selects a center and service.
5. Customer selects a date and vehicle category.
6. Frontend requests availability grouped by wash bay and time.
7. Customer selects a slot.
8. Frontend submits a booking.
9. Backend returns success or HTTP 409 when the slot was taken.
10. Customer sees booking details, cancellation status, and history.

Owner and admin flows use role-specific route groups and APIs. Owner pages must never expose controls for centers not owned by the logged-in user.

## 4. Backend architecture

### 4.1 Backend folder structure

```text
backend/
  src/
    app.ts
    server.ts
    config/
      env.ts
      database.ts
    modules/
      auth/
      users/
      centers/
      bays/
      services/
      vehicles/
      availability/
      bookings/
      admin/
      audit/
    middleware/
      auth.ts
      authorize.ts
      validate.ts
      error-handler.ts
      request-logger.ts
    errors/
    utils/
    types/
  prisma/
    schema.prisma
    migrations/
    seed.ts
  tests/
    integration/
    unit/
```

### 4.2 Request lifecycle

1. Express router selects the module route.
2. Zod middleware validates and transforms request input.
3. Authentication middleware resolves the user from the access token.
4. Authorization middleware checks role and, when applicable, ownership.
5. A thin controller calls the appropriate service.
6. A service enforces business rules and performs Prisma operations.
7. Critical operations use a Prisma transaction.
8. Central error middleware converts domain errors into consistent HTTP responses.

Controllers should not contain booking rules or direct database transaction logic. Services should own domain behavior. Prisma is used directly from services for this project; a repository layer is unnecessary unless testability or query reuse becomes a problem.

### 4.3 Domain modules

- `auth`: registration, login, access-token refresh, logout, current user.
- `users`: profile and account settings.
- `centers`: center registration, public center search/details, owner center management.
- `bays`: wash-bay creation, update, activation, and maintenance state.
- `services`: center services and per-category prices/durations.
- `vehicles`: customer vehicle CRUD.
- `availability`: operating hours, closures, and available slots.
- `bookings`: creation, customer cancellation, status transitions, and history.
- `admin`: center approval/suspension and platform-level management.
- `audit`: audit log queries and writes.

The `availability` module should not duplicate booking logic. It should expose read-only availability calculations. The `bookings` service must repeat the availability and conflict checks at write time.

### 4.4 Error and response conventions

Use a consistent error response:

```text
{
  "error": {
    "code": "BOOKING_CONFLICT",
    "message": "This wash bay is no longer available for the selected time.",
    "details": []
  }
}
```

Recommended status codes:

- `400` for malformed input.
- `401` for missing or invalid authentication.
- `403` for authenticated but unauthorized access.
- `404` for missing resources.
- `409` for booking conflicts and invalid concurrent state changes.
- `422` for domain validation failures that are syntactically valid.
- `500` for unexpected server errors.

Do not expose database errors, stack traces, or internal SQL to clients.

## 5. Database architecture

### 5.1 Enumerations

- `UserRole`: `CUSTOMER`, `CENTER_OWNER`, `ADMIN`.
- `CenterStatus`: `PENDING`, `ACTIVE`, `SUSPENDED`.
- `VehicleCategory`: `TWO_WHEELER`, `THREE_WHEELER`, `FOUR_WHEELER`.
- `BayStatus`: `ACTIVE`, `INACTIVE`, `MAINTENANCE`.
- `ServiceStatus`: `ACTIVE`, `INACTIVE`.
- `BookingStatus`: `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`.
- `RefreshTokenStatus` is represented by `revokedAt` and `expiresAt`; a separate enum is unnecessary.

### 5.2 Core entities

#### User

Stores account identity and role.

- `id`
- `email` unique
- `passwordHash`
- `name`
- `phone` nullable
- `role`
- `isActive`
- `createdAt`, `updatedAt`

The role is server-controlled. A registration request can create `CUSTOMER` or `CENTER_OWNER`; it cannot create `ADMIN`.

#### RefreshToken

Stores rotated refresh-token hashes for revocation.

- `id`
- `userId`
- `tokenHash` unique
- `expiresAt`
- `revokedAt` nullable
- `createdAt`

Access JWTs remain stateless. Refresh tokens are stored as hashes, never raw tokens.

#### Center

Represents a registered washing center.

- `id`
- `ownerId`
- `name`
- `description` nullable
- `address`
- `city`
- `state`
- `postalCode`
- `latitude`, `longitude` nullable
- `timezone`
- `status`
- `createdAt`, `updatedAt`

`timezone` is required because booking dates and operating hours are interpreted in local center time. Store booking timestamps in UTC.

#### CenterOperatingHours

Defines recurring weekly hours.

- `id`
- `centerId`
- `dayOfWeek`
- `openTime`
- `closeTime`
- `isClosed`

The unique key is `(centerId, dayOfWeek)`. Cross-midnight opening hours are not supported in the initial design; close time must be later than open time.

#### CenterClosure

Defines special closed dates.

- `id`
- `centerId`
- `date`
- `reason` nullable
- `createdAt`

The unique key is `(centerId, date)`. A closure overrides recurring hours.

#### WashBay

Represents one physical wash bay.

- `id`
- `centerId`
- `name`
- `description` nullable
- `status`
- `createdAt`, `updatedAt`

The unique key is `(centerId, name)`. A bay can handle all supported vehicle categories in the initial design. Category-specific bay capabilities can be added later without changing booking behavior.

#### Service

Represents a center-owned service offering.

- `id`
- `centerId`
- `name`
- `description` nullable
- `status`
- `createdAt`, `updatedAt`

The unique key is `(centerId, name)`. Services are center-specific, not global catalog entries.

#### ServiceVehiclePricing

Defines price and duration for one service and vehicle category.

- `id`
- `serviceId`
- `vehicleCategory`
- `price`
- `durationMinutes`
- `createdAt`, `updatedAt`

The unique key is `(serviceId, vehicleCategory)`. Price uses `DECIMAL(10,2)`, and duration must be greater than zero.

#### Vehicle

Represents a customer's vehicle.

- `id`
- `ownerId`
- `category`
- `registrationNumber`
- `make` nullable
- `model` nullable
- `isActive`
- `createdAt`, `updatedAt`

`registrationNumber` should be unique. A customer can only manage their own vehicles.

#### Booking

Stores a confirmed or historical appointment.

- `id`
- `customerId`
- `centerId`
- `bayId`
- `serviceId`
- `vehicleId`
- `vehicleCategory` snapshot
- `vehicleRegistrationNumber` snapshot
- `serviceName` snapshot
- `durationMinutes` snapshot
- `price` snapshot
- `startAt`
- `endAt`
- `status`
- `cancellationReason` nullable
- `cancelledAt` nullable
- `createdAt`, `updatedAt`

The booking stores service, price, category, registration number, and duration snapshots so historical records remain accurate after service or vehicle changes.

`centerId` is included for direct center queries and authorization. The booking service must verify that `bayId` and `serviceId` belong to the same center. Database foreign keys enforce the individual relations, but cross-table consistency is enforced by the transaction.

#### BookingStatusHistory

Records status changes for auditability.

- `id`
- `bookingId`
- `fromStatus`
- `toStatus`
- `changedById`
- `reason` nullable
- `createdAt`

This is useful for owner/admin status management and debugging.

#### AuditLog

Records platform-level administrative actions.

- `id`
- `actorId`
- `action`
- `entityType`
- `entityId`
- `metadata` nullable
- `createdAt`

The initial implementation can write audit records for center approval/suspension, role changes, and booking status changes. It should not store passwords or tokens.

### 5.3 Relationships

- `User` 1:N `Center` through `Center.ownerId`.
- `User` 1:N `Vehicle` through `Vehicle.ownerId`.
- `User` 1:N `Booking` through `Booking.customerId`.
- `User` 1:N `RefreshToken`.
- `User` 1:N `BookingStatusHistory` through `changedById`.
- `User` 1:N `AuditLog` through `actorId`.
- `Center` 1:N `WashBay`.
- `Center` 1:N `Service`.
- `Center` 1:N `CenterOperatingHours`.
- `Center` 1:N `CenterClosure`.
- `Center` 1:N `Booking`.
- `Service` 1:N `ServiceVehiclePricing`.
- `Service` 1:N `Booking`.
- `WashBay` 1:N `Booking`.
- `Vehicle` 1:N `Booking`.
- `Booking` 1:N `BookingStatusHistory`.

Foreign keys use `RESTRICT` for entities referenced by bookings. Centers, services, bays, and vehicles should be deactivated rather than deleted once historical bookings exist.

### 5.4 Important indexes

- `User(email)` unique.
- `Center(ownerId, status)`.
- `Center(status, city)`.
- `WashBay(centerId, status)`.
- `Service(centerId, status)`.
- `ServiceVehiclePricing(serviceId, vehicleCategory)` unique.
- `Vehicle(ownerId, isActive)`.
- `Booking(customerId, createdAt)`.
- `Booking(centerId, status, startAt)`.
- `Booking(bayId, status, startAt, endAt)` for overlap checks.
- `CenterClosure(centerId, date)` unique.
- `CenterOperatingHours(centerId, dayOfWeek)` unique.

## 6. API module structure

All routes are prefixed with `/api`. Routes are versioned only if a future incompatible API is introduced; `/api/v1` is unnecessary for this project.

### 6.1 Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Registration validates role selection. `ADMIN` cannot be created through a public endpoint.

### 6.2 Users

- `GET /api/users/me`
- `PATCH /api/users/me`
- `PATCH /api/users/me/password`

### 6.3 Centers

- `GET /api/centers` public search by city, name, and status.
- `GET /api/centers/:centerId` public active-center details.
- `POST /api/centers` center owner creates a pending center.
- `PATCH /api/centers/:centerId` owner updates own center.
- `PATCH /api/centers/:centerId/status` admin approves/suspends.

The public center detail response includes active services, active bays, and operating hours but no private owner data.

### 6.4 Bays

- `GET /api/centers/:centerId/bays`
- `POST /api/centers/:centerId/bays`
- `PATCH /api/centers/:centerId/bays/:bayId`

The owner must own the center. The public center detail endpoint should expose only active bays.

### 6.5 Services and pricing

- `GET /api/centers/:centerId/services`
- `POST /api/centers/:centerId/services`
- `PATCH /api/centers/:centerId/services/:serviceId`
- `PUT /api/centers/:centerId/services/:serviceId/pricing`

Pricing is a full replacement for the selected service's category rows. The API must reject duplicate categories and invalid durations/prices.

### 6.6 Vehicles

- `GET /api/vehicles`
- `POST /api/vehicles`
- `PATCH /api/vehicles/:vehicleId`
- `DELETE /api/vehicles/:vehicleId`

Delete should deactivate the vehicle if bookings reference it. A hard delete is only allowed for a vehicle with no bookings.

### 6.7 Availability

- `GET /api/centers/:centerId/availability?date=YYYY-MM-DD&serviceId=...&vehicleCategory=...`

The response contains available start times grouped by bay. The server:

1. Validates the center, service, and category pricing.
2. Uses the center's timezone to interpret the date.
3. Applies recurring hours and special closures.
4. Excludes maintenance/inactive bays.
5. Excludes overlapping active bookings.
6. Returns only complete slots that fit the service duration.

Availability is advisory. The booking endpoint repeats all checks.

### 6.8 Bookings

- `POST /api/bookings`
- `GET /api/bookings` current customer's bookings.
- `GET /api/bookings/:bookingId`
- `POST /api/bookings/:bookingId/cancel`
- `PATCH /api/bookings/:bookingId/status`
- `GET /api/centers/:centerId/bookings` owner booking list.

Booking creation input includes:

- `centerId`
- `bayId`
- `serviceId`
- `vehicleId`
- `startAt`

The server resolves the service price and duration from `ServiceVehiclePricing`, verifies the vehicle category, and calculates `endAt`. The client must not send price or duration.

The status endpoint is owner/admin only. The cancellation endpoint is customer/owner/admin with role-specific rules.

### 6.9 Admin

- `GET /api/admin/centers`
- `PATCH /api/admin/centers/:centerId/status`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:userId/role`
- `GET /api/admin/audit`

Role changes and center status changes should create audit records.

## 7. Authentication and authorization

### 7.1 Authentication

- Passwords are hashed with bcrypt.
- Login returns a short-lived access JWT and a refresh token.
- Access JWTs contain `sub` and role claims only; do not include passwords or private profile data.
- Refresh tokens are random high-entropy values, stored as hashes in MySQL.
- Refresh tokens rotate on use and are revoked on logout.
- Access tokens expire in minutes; refresh tokens expire in days.
- Authentication failures return `401`, and authorization failures return `403`.

### 7.2 Role-based authorization

- `CUSTOMER`:
  - Manage own profile and vehicles.
  - Create and view own bookings.
  - Cancel own eligible bookings.
- `CENTER_OWNER`:
  - Manage centers owned by that user.
  - Manage bays, services, pricing, hours, closures, and bookings for owned centers.
  - Cannot access another owner's center.
- `ADMIN`:
  - Approve/suspend centers.
  - Manage roles and platform-wide status.
  - Review audit logs.
  - Access all centers for support.

Ownership is checked in services, not only in route middleware. This protects against a future route that accidentally omits middleware.

### 7.3 Authorization rules

- Center status must be `ACTIVE` for public discovery and customer booking.
- A center owner cannot manage a center until it is owned by that account.
- A customer cannot book using another customer's vehicle.
- A booking can only be viewed by its customer, its center owner, or an admin.
- Status changes are restricted to the center owner or admin.
- The backend must never trust a client-supplied role or owner ID.

## 8. Concurrent booking conflict prevention

MySQL does not provide a PostgreSQL-style exclusion constraint. WashBay will therefore use a transaction and a row lock on the selected wash bay.

### 8.1 Transaction sequence

1. Start a MySQL transaction.
2. Lock the selected `WashBay` row using `SELECT ... FOR UPDATE`.
3. Verify the bay is active and belongs to the requested center.
4. Verify the service is active and belongs to the same center.
5. Verify the category pricing exists and the requested vehicle belongs to the customer.
6. Calculate `endAt` from the category duration.
7. Perform a current-read overlap query for active booking statuses.
8. If an overlapping booking exists, throw a booking-conflict domain error.
9. Insert the booking and status-history row.
10. Commit the transaction.

The overlap condition is:

```text
existing.startAt < requestedEndAt
AND existing.endAt > requestedStartAt
AND existing.status IN (CONFIRMED, IN_PROGRESS)
```

### 8.2 Why the bay row lock works

Every booking creation for a particular bay acquires the same bay row lock. Two concurrent requests cannot both pass the lock step:

- The first request locks the bay row and completes the overlap check and insert.
- The second request waits for the lock.
- After the first transaction commits, the second transaction rechecks availability using the new committed booking.
- The second request then receives HTTP 409.

The lock serializes all booking creation for that bay. Different bays can be booked concurrently.

The overlap query should be a current read, not a stale consistent snapshot. The transaction should use MySQL's normal `READ COMMITTED` or a carefully defined transaction behavior suitable for this write pattern. The implementation should verify the selected isolation behavior with integration tests.

### 8.3 Race handling

The API must map the booking-conflict domain error to HTTP 409. It must not convert all database errors to 409. A true MySQL deadlock or lock timeout should be handled as a retryable server error or a controlled conflict, with explicit logging.

The availability endpoint is advisory and can be stale. The booking endpoint is authoritative and repeats the same checks under the bay lock.

### 8.4 Test scenarios

- Two simultaneous requests for the same bay and exact same time.
- Two simultaneous requests for overlapping intervals.
- Requests for adjacent intervals, which must succeed.
- Requests for different bays at the same time, which must succeed.
- Cancellation followed by a booking for the released slot.
- Booking while a prior booking is `COMPLETED`, `CANCELLED`, or `NO_SHOW`.
- Service duration changes after a booking is created.
- Center closure and operating-hour boundary cases.

## 9. Important business rules and edge cases

### 9.1 Center and owner rules

- A center starts in `PENDING` status after owner registration.
- Only an admin can set a center to `ACTIVE`.
- Public search and customer booking include only `ACTIVE` centers.
- A suspended center cannot receive new bookings.
- Existing bookings remain visible after suspension.
- Center owners can manage only their own centers.
- Center owners may own multiple centers.

### 9.2 Service and pricing rules

- A service can have pricing for 2W, 3W, and 4W, but it does not need all categories.
- Price must be greater than zero.
- Duration must be greater than zero.
- A service/category pair is unique.
- A service can be deactivated; historical bookings remain unchanged.
- A service's price or duration changes only for future bookings.
- Booking creation must use the current price/duration and snapshot them.
- A booking cannot use a category without a matching service pricing row.

### 9.3 Vehicle rules

- A customer can only book with an owned vehicle.
- The vehicle category must have service pricing.
- A vehicle can be deactivated but not deleted while referenced by bookings.
- Registration number must be unique.
- A vehicle category change should be restricted if future bookings exist, or should require explicit confirmation.

### 9.4 Availability rules

- Only active bays are available.
- The selected date must be within a center's operating hours.
- A special closure overrides recurring hours.
- A booking cannot start before opening or end after closing.
- A booking cannot cross midnight.
- Slots are generated using the service duration; partial slots are not offered.
- Availability uses the center's timezone, while API timestamps are UTC.
- A center's timezone change requires careful handling of existing bookings and should be admin-controlled.

### 9.5 Booking rules

- A customer can create a booking only for an active center.
- A booking must use a bay and service from the same center.
- The booking start time must be in the future.
- The booking interval must not overlap an active booking.
- `CONFIRMED` and `IN_PROGRESS` bookings block availability.
- `COMPLETED`, `CANCELLED`, and `NO_SHOW` bookings do not block availability.
- The server calculates `endAt`; the client cannot submit price or duration.
- A customer can cancel only their own `CONFIRMED` booking.
- A cancellation cutoff should be configurable, for example 30 minutes before start.
- A center owner or admin can cancel a booking according to platform policy.
- Cancellation is idempotent: cancelling an already cancelled booking returns the existing state, not a database error.
- A booking cannot be cancelled after it has started unless an owner/admin explicitly performs the action.

### 9.6 Status transitions

Recommended transitions:

- `CONFIRMED` -> `IN_PROGRESS`
- `CONFIRMED` -> `CANCELLED`
- `CONFIRMED` -> `NO_SHOW`
- `IN_PROGRESS` -> `COMPLETED`
- `IN_PROGRESS` -> `CANCELLED` only by owner/admin

Invalid transitions return `409` or `422`. Every change creates a `BookingStatusHistory` row. Status changes should be performed in a transaction.

### 9.7 Data integrity and deletion

- Do not hard-delete centers, services, bays, or vehicles with booking history.
- Use status fields for deactivation.
- Use `RESTRICT` foreign keys for booking references.
- Keep booking snapshots for historical reporting.
- Audit administrative changes.
- Never log passwords, access tokens, refresh tokens, or password hashes.

## 10. Testing strategy

### Backend

- Unit-test service rules such as status transitions, cancellation cutoff, and pricing selection.
- Integration-test each module through Supertest.
- Use a dedicated test MySQL database or a disposable container.
- Run Prisma migrations before tests.
- Test authorization and ownership for every protected route.
- Test concurrent booking requests using two database connections.
- Test HTTP 409 behavior and that only one request succeeds.
- Test availability boundaries, closures, and category duration.

### Frontend

- Use React Testing Library for route guards and key form flows.
- Test login, customer booking flow, owner center management, and admin approval.
- Test API error handling, especially HTTP 409.
- Test Zod schemas and form validation.
- Mock Axios responses; do not test actual backend behavior through frontend unit tests.

### End-to-end

For the initial project, a small end-to-end smoke test is enough:

1. Register customer.
2. Register center owner and center.
3. Admin activates center.
4. Owner creates bay/service/pricing.
5. Customer creates booking.
6. Customer sees booking.
7. Owner changes status.
8. Customer cancels an eligible booking.

## 11. Development roadmap

### Phase 1: Project foundation

- Create separate frontend and backend repositories or folders.
- Configure TypeScript strict mode, Vite, Express, ESLint, and test runners.
- Add environment templates and shared API conventions.
- Configure Prisma and MySQL.
- Create the initial Prisma schema and migration.
- Add seed data for roles and development users.

### Phase 2: Authentication and users

- Implement registration, login, refresh, logout, and current-user APIs.
- Add bcrypt hashing and JWT middleware.
- Implement role middleware and profile endpoints.
- Add backend auth tests.
- Build login, registration, and route guard UI.

### Phase 3: Centers and platform administration

- Implement center creation and owner ownership checks.
- Implement public center search/detail.
- Implement admin center approval/suspension.
- Add audit logging for center status changes.
- Build owner center form and admin center-management UI.

### Phase 4: Bays, services, pricing, and operating hours

- Implement bay CRUD/status.
- Implement center service CRUD.
- Implement per-category price/duration rows.
- Implement recurring operating hours and closures.
- Build owner management screens.
- Test category and duration validation.

### Phase 5: Customer vehicles

- Implement vehicle CRUD.
- Implement category and registration validation.
- Add customer vehicle UI.
- Test owner-only vehicle access.

### Phase 6: Availability

- Implement center timezone handling.
- Generate slots from operating hours, closures, bay status, service duration, and active bookings.
- Implement public availability API.
- Build center detail and slot-selection UI.
- Test boundary intervals and closure behavior.

### Phase 7: Booking creation and concurrency

- Implement booking service transaction and bay row lock.
- Implement overlap query and HTTP 409 mapping.
- Add booking snapshots and status history.
- Test concurrent requests against MySQL.
- Build customer booking submission and conflict UI.

### Phase 8: Booking management

- Implement customer cancellation rules.
- Implement owner/admin status transitions.
- Implement center booking list and customer booking history.
- Add status-history display.
- Test transition and cancellation edge cases.

### Phase 9: Quality and portfolio polish

- Add integration and frontend component tests.
- Add API documentation or an OpenAPI-style route reference.
- Improve loading, empty, error, and confirmation states.
- Run strict TypeScript checks and linting.
- Add a README with setup, test, seed, and architecture instructions.
- Verify the full smoke-test flow.

## 12. Decisions to revisit after the initial release

- Add category-specific bay capabilities if centers need different bays for 2W, 3W, and 4W vehicles.
- Add payments or deposits only if the project is expanded beyond booking management.
- Add notifications after the core booking flow is stable.
- Add TanStack Query if server-state caching and invalidation become complex.
- Add a queue or worker only if asynchronous notifications or reports are required.
- Add Redis only if rate limiting or distributed caching becomes necessary.
- Add a separate reporting service only if reporting workloads materially affect the main database.

These additions are intentionally deferred because they would add infrastructure complexity without being required for the current portfolio scope.
