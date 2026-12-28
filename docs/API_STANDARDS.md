# WashBay API Standards

All WashBay API responses use a consistent JSON envelope. This applies to both success and error
responses.

## Success response

Every successful response has this shape:

```json
{
  "success": true,
  "data": {},
  "message": "Optional human-readable message",
  "meta": {
    "requestId": "a-server-generated-or-client-provided-correlation-id",
    "timestamp": "2026-12-15T16:43:45.581Z"
  }
}
```

Rules:

- `success` is always `true`.
- `data` contains the resource or operation result.
- `message` is optional and is used only for a short user-facing explanation.
- `meta.requestId` is the request correlation ID.
- `meta.timestamp` is an ISO 8601 UTC timestamp.
- `200 OK` is used for successful reads and updates.
- `201 Created` is used when a new resource is created.

Controllers should call `sendSuccess` or `sendCreated` instead of calling `response.json` directly.
The response utility owns the envelope and timestamp.

## Error response

Every error response has this shape:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": []
  },
  "meta": {
    "requestId": "a-server-generated-or-client-provided-correlation-id",
    "timestamp": "2026-12-15T16:43:45.581Z"
  }
}
```

Rules:

- `success` is always `false`.
- `error.code` is a stable, machine-readable uppercase identifier.
- `error.message` is safe for clients and does not expose internal implementation details.
- `error.details` is optional. It contains field-level validation details or other safe context.
- `meta` follows the same request ID and timestamp rules as successful responses.

Controllers and services should throw `ApplicationError` for expected domain or HTTP failures.
The centralized error middleware converts errors into the standard response.

## HTTP status codes

Use the following status codes:

- `200 OK`: successful read or update.
- `201 Created`: a resource was created.
- `400 Bad Request`: malformed JSON or a syntactically invalid request.
- `401 Unauthorized`: authentication is missing or invalid.
- `403 Forbidden`: authentication succeeded but the user lacks permission.
- `404 Not Found`: the route or requested resource does not exist.
- `409 Conflict`: a unique constraint or domain conflict prevents the operation.
- `422 Unprocessable Entity`: JSON syntax is valid but Zod validation failed.
- `413 Payload Too Large`: the request body exceeds the configured limit.
- `429 Too Many Requests`: authentication attempts exceed the configured rate limit.
- `500 Internal Server Error`: an unexpected server or database failure occurred.

Do not use `500` for ordinary validation, authorization, or missing-resource cases.

## Booking errors

Booking APIs use the standard error envelope with these domain codes:

- `BOOKING_CONFLICT`: the selected bay already has an overlapping active booking.
- `WASH_BAY_UNAVAILABLE`: the selected bay is inactive or unavailable.
- `BOOKING_OUTSIDE_OPERATING_HOURS`: the requested interval is outside operating hours.
- `BOOKING_IN_PAST`: the requested start time is in the past.
- `CANCELLATION_NOT_ALLOWED`: the booking is not eligible for customer cancellation.
- `INVALID_STATUS_TRANSITION`: the requested owner status transition is not allowed.

## Review and dashboard errors

Review APIs use:

- `REVIEW_NOT_ELIGIBLE`: the booking is not completed.
- `REVIEW_ALREADY_EXISTS`: the booking already has a review.

Dashboard APIs use:

- `CENTER_NOT_FOUND`: the requested center does not exist.
- `FORBIDDEN`: the authenticated owner does not own the requested center.

Recorded booking value in dashboard responses is the sum of booking price snapshots. It does not
represent collected revenue because WashBay does not currently integrate a payment gateway.

## Application errors

`ApplicationError` contains:

- `statusCode`: a supported HTTP status.
- `code`: a stable machine-readable error code.
- `message`: a safe client-facing message.
- `details`: optional safe details.

Example:

```ts
throw new ApplicationError(
  HttpStatus.CONFLICT,
  'RESOURCE_CONFLICT',
  'A record with the provided unique value already exists.',
)
```

## Error mapping

The centralized `mapToApplicationError` function handles:

- `ApplicationError`: preserved as-is.
- Zod `ZodError`: mapped to `422 VALIDATION_ERROR`.
- Invalid JSON: mapped to `400 INVALID_JSON`.
- Prisma known request errors:
  - `P2002`: `409 RESOURCE_CONFLICT`.
  - `P2003` and `P2014`: `409 RELATION_CONFLICT`.
  - `P2025`, `P2018`, and `P2001`: `404 RESOURCE_NOT_FOUND`.
  - `P2000`: `422 INVALID_DATABASE_VALUE`.
  - Database connection errors: `500 DATABASE_UNAVAILABLE`.
  - Missing table or column errors: `500 DATABASE_SCHEMA_ERROR`.
  - Other Prisma request errors: `500 DATABASE_ERROR`.
- Unknown errors: `500 INTERNAL_SERVER_ERROR`.

Prisma error metadata, database messages, SQL, and stack traces are not sent to clients.

## Zod validation details

Zod issues are converted into safe field details:

```json
{
  "code": "invalid_type",
  "path": ["email"],
  "message": "Invalid input: expected string, received undefined"
}
```

The backend remains the source of truth. Frontend validation is not a substitute for backend Zod
validation.

## Correlation IDs

The `x-correlation-id` middleware:

1. Reuses a valid client-provided `x-correlation-id`.
2. Generates a UUID when the header is missing or invalid.
3. Adds the ID to the response header.
4. Adds it to the success/error response metadata.
5. Adds it to request logs.

Valid client IDs contain 1-128 ASCII letters, digits, or hyphens. Invalid IDs are replaced by a
generated UUID.

## Logging and production safety

- Request logs contain method, path, status code, duration, and correlation ID.
- Request bodies, passwords, JWTs, refresh tokens, and secrets are never logged.
- Unknown errors are logged on the server.
- Production logs contain error name and message, but not stack traces.
- Development logs may include a stack trace for debugging.
- Client responses never expose stack traces or database error details.

## Reusable utilities

- `sendSuccess`: sends a standard `200` success response.
- `sendCreated`: sends a standard `201` success response.
- `sendError`: sends a standard error response.
- `ApplicationError`: represents expected application failures.
- `mapToApplicationError`: normalizes Zod, Prisma, JSON, application, and unknown errors.
- `errorHandler`: sends the normalized response and performs server-side logging.
