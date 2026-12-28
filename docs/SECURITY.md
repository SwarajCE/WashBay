# WashBay Backend Security Decisions

This document records the security decisions for the initial WashBay backend. The goal is to
provide a portfolio-quality secure baseline without unnecessary infrastructure or dependencies.

## Security controls

### Helmet

The Express application uses Helmet to set security-related HTTP headers:

- Content Security Policy.
- Frame protection.
- MIME sniffing protection.
- Cross-origin resource policy.
- HSTS where HTTPS is used.

Helmet is configured in `src/app.ts`. It is a first-party Express security middleware and is not a
replacement for HTTPS or secure hosting configuration.

### CORS

CORS is strict:

- The configured `FRONTEND_URL` is the only browser origin allowed.
- Requests without an `Origin` header remain available to server-to-server clients.
- Other origins receive a structured `403 FORBIDDEN_ORIGIN` response.
- Allowed methods are limited to `GET`, `POST`, `PATCH`, `PUT`, `DELETE`, and `OPTIONS`.
- Allowed headers are limited to `Authorization`, `Content-Type`, and `X-Correlation-ID`.
- Credentials are not enabled.

The frontend origin is validated as a URL and normalized in environment configuration.

### Authentication endpoint rate limiting

Authentication routes use `express-rate-limit`:

- Customer registration.
- Center-owner registration.
- Login.

The limiter uses the client IP, a configurable window, and a configurable request limit. It uses
standard rate-limit response headers and returns the standard WashBay error envelope with
`429 TOO_MANY_REQUESTS`.

The in-memory store is appropriate for a single Node.js process in this portfolio project. A
distributed store would be required if the application runs across multiple instances.

### Request body limits

The JSON parser is limited to `REQUEST_BODY_LIMIT`, defaulting to `1mb`. Oversized requests return
`413 REQUEST_TOO_LARGE`.

The limit is a defense against excessive memory use, but it is not a substitute for application
validation or reverse-proxy limits.

### Environment configuration

Environment variables are parsed through Zod at startup:

- `DATABASE_URL` must use the MySQL protocol.
- `JWT_SECRET` must be at least 32 characters.
- Production `JWT_SECRET` values must be at least 64 characters.
- Placeholder secrets are rejected.
- `JWT_EXPIRES_IN` must use a supported duration format.
- `FRONTEND_URL` must be a valid URL.
- Rate-limit values must be positive integers.
- Request body limits must use `kb` or `mb`.

Real secrets are never committed. `.env.example` contains placeholders only.

### Input validation and mass assignment

Registration and login bodies are validated with strict Zod schemas:

- Unknown fields are rejected.
- Email addresses are trimmed, normalized, and validated.
- Registration names are bounded.
- Registration passwords are bounded and require lowercase, uppercase, number, and special
  characters.
- Login passwords are bounded without applying registration-strength rules.

The controllers pass only validated values to services. Client-provided roles are rejected.
Registration always assigns `CUSTOMER` or `CENTER_OWNER` from the route, never from request data.

### Password hashing

Passwords are hashed with bcrypt at 12 rounds:

- Registration stores only `passwordHash`.
- Login uses `bcrypt.compare`.
- Unknown emails still perform a bcrypt comparison against a dummy hash to reduce timing
  differences.
- Password hashes are excluded from all API responses.

### JWT authentication

Access tokens:

- Use the `JWT_SECRET` environment variable.
- Use the HS256 algorithm explicitly.
- Have a configured expiration.
- Contain only `userId` and `role`.
- Are extracted only from `Authorization: Bearer <token>`.
- Are verified with the HS256 algorithm allowlist.
- Have their payload shape checked before use.

Expired, malformed, invalid-signature, and invalid-payload tokens return the safe
`401 INVALID_OR_EXPIRED_TOKEN` response.

The backend checks database account existence and `isActive` after JWT verification. A valid token
for a deleted or inactive account is rejected.

### Authorization and ownership

Authorization is enforced in backend middleware:

- `authorizeRoles` checks the authenticated role.
- `authorizeCenterOwnership` checks center owner identity.
- `authorizeBookingOwnership` checks customer or center-owner ownership.
- `authorizeUserOwnership` checks account ownership.
- Administrators receive platform-wide access only through explicit role checks.

Authorization is not delegated to the frontend. Resource IDs are validated before database
queries, and ownership is checked against the database rather than trusting request fields.

### Prisma and SQL injection

Application database access uses Prisma:

- User, center, booking, and ownership queries use Prisma filters and relations.
- Prisma parameterizes values and avoids raw SQL interpolation.
- The health probe uses a tagged Prisma `$queryRaw` template, which parameterizes the probe value.
- Unsafe raw-query APIs are not used.

No application code concatenates request input into SQL.

### Safe error handling

The centralized error handler:

- Returns a standard structured response.
- Maps Zod validation errors to `422`.
- Maps Prisma conflicts and missing records to safe `409` or `404` responses.
- Maps database failures to safe `500` responses.
- Does not expose database messages, SQL, stack traces, or internal paths.
- Logs unknown errors with a correlation ID.
- Production logs contain error names and correlation IDs, but not messages or stack traces.

Authentication failures use generic messages to reduce account enumeration.

### Request correlation

Each request receives a validated correlation ID:

- A valid client-provided `x-correlation-id` is reused.
- Invalid or missing IDs receive a generated UUID.
- The ID is returned in the response header and response metadata.
- Request logs include the correlation ID.

This helps investigate security incidents without logging credentials or tokens.

### What is intentionally not included

The initial portfolio backend does not add:

- Refresh-token storage.
- Redis-backed distributed rate limiting.
- A web application firewall.
- Secrets-manager integration.
- MFA or password breach detection.
- A separate security service.

These features require additional infrastructure or product requirements and would add unnecessary
complexity to the current project.
