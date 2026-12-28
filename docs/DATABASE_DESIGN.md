# WashBay Database Design

The initial relational database is defined in
[`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma). It uses MySQL and Prisma.

The design follows the approved architecture: a modular monolith, relational database, role-based
authorization, center ownership, service-specific category pricing, bay-level booking, and
historical status tracking.

## Entity relationship overview

```text
User 1 ────────< WashingCenter
User 1 ────────< Booking
User 1 ────────< Review
User 1 ────────< BookingStatusHistory

WashingCenter 1 ────────< OperatingHours
WashingCenter 1 ────────< WashBay
WashingCenter 1 ────────< Service
WashingCenter 1 ────────< Booking
WashingCenter 1 ────────< Review

Service 1 ────────< ServicePricing
Service 1 ────────< Booking

ServicePricing 1 ────────< Booking
WashBay 1 ────────< Booking
Booking 1 ────────< BookingStatusHistory
Booking 1 ────────1 Review
```

The schema does not contain a separate `Vehicle` model in this initial milestone. A booking stores
the selected vehicle category and registration number as booking data. This keeps the schema
focused while still supporting 2W, 3W, and 4W category pricing.

## Enum definitions

### Role

- `CUSTOMER`
- `CENTER_OWNER`
- `ADMIN`

The role is stored on `User`. Public registration should only create `CUSTOMER` or `CENTER_OWNER`;
administrator creation remains a privileged operation.

### CenterStatus

- `PENDING`
- `ACTIVE`
- `SUSPENDED`

A center begins as `PENDING` and becomes `ACTIVE` only after administrative approval.

### DayOfWeek

- `MONDAY` through `SUNDAY`

This enum makes recurring operating-hour rows explicit and avoids ambiguous integer day values.

### BayStatus

- `ACTIVE`
- `INACTIVE`
- `MAINTENANCE`

Only `ACTIVE` bays should be selectable for new bookings.

### ServiceStatus

- `ACTIVE`
- `INACTIVE`

Inactive services remain related to historical bookings but should not be offered for new bookings.

### VehicleCategory

- `TWO_WHEELER`
- `THREE_WHEELER`
- `FOUR_WHEELER`

The category is used by `ServicePricing` and copied into `Booking` as a snapshot.

### BookingStatus

- `CONFIRMED`
- `IN_PROGRESS`
- `COMPLETED`
- `CANCELLED`
- `NO_SHOW`

`CONFIRMED` and `IN_PROGRESS` are the active statuses that block bay availability. The application
must enforce valid status transitions and create a `BookingStatusHistory` row for each transition.

## Models

### User

Stores account identity and role-based authorization.

Fields:

- `id`: integer primary key with automatic increment.
- `email`: unique login identifier.
- `passwordHash`: bcrypt hash; the raw password is never stored.
- `name`: display name.
- `phone`: optional contact number.
- `role`: `Role`, defaulting to `CUSTOMER`.
- `isActive`: allows account suspension without deleting account history.
- `createdAt` and `updatedAt`: account lifecycle timestamps.

Relationships:

- One `User` can own many `WashingCenter` rows.
- One `User` can make many `Booking` rows.
- One `User` can write many `Review` rows.
- One `User` can perform many `BookingStatusHistory` changes.

Indexes:

- Unique index on `email`.
- Composite index on `(role, isActive)` for role/user administration queries.

### WashingCenter

Represents one registered washing center.

Fields:

- `id`: integer primary key.
- `ownerId`: foreign key to `User`.
- `name`, `description`, `address`, `city`, `state`, `postalCode`, `phone`, and `email`.
- `timezone`: IANA-style center timezone, for example `Asia/Kolkata`.
- `latitude` and `longitude`: optional decimal coordinates.
- `status`: `CenterStatus`, defaulting to `PENDING`.
- `createdAt` and `updatedAt`.

Relationships:

- Many `WashingCenter` rows belong to one `User`.
- One center has many `OperatingHours`, `WashBay`, `Service`, `Booking`, and `Review` rows.

Constraints and indexes:

- Unique `(ownerId, name)` prevents one owner from creating duplicate center names.
- Index `(status, city)` supports public center searches.
- Index `(status, name)` supports public name search and name sorting.
- Index `(ownerId, status)` supports owner dashboard queries.

### OperatingHours

Stores recurring weekly hours for a center.

Fields:

- `id`: integer primary key.
- `washingCenterId`: foreign key to `WashingCenter`.
- `dayOfWeek`: `DayOfWeek`.
- `openTime` and `closeTime`: optional MySQL `TIME` values.
- `isClosed`: explicit closure flag.
- `createdAt` and `updatedAt`.

Relationships:

- Many `OperatingHours` rows belong to one center.

Constraints and indexes:

- Unique `(washingCenterId, dayOfWeek)` allows only one recurring hours record per day.
- Index `(washingCenterId, isClosed)` supports active-hours queries.

For a closed day, the application should set `isClosed` to `true` and leave the times null. The
application must also validate that closing time is later than opening time and reject
cross-midnight hours in the initial design.

### WashBay

Represents one physical wash bay in a center.

Fields:

- `id`: integer primary key.
- `washingCenterId`: foreign key to `WashingCenter`.
- `name`: bay label, such as `Bay 1`.
- `description`: optional bay details.
- `status`: `BayStatus`, defaulting to `ACTIVE`.
- `createdAt` and `updatedAt`.

Relationships:

- Many bays belong to one center.
- One bay can have many `Booking` rows.
- A bay has a unique database ID and a unique name within its center.
- A bay status determines whether it is available for new bookings.

Constraints and indexes:

- Unique `(washingCenterId, name)` prevents duplicate bay names in one center.
- Index `(washingCenterId, status)` supports active-bay queries.

### Service

Represents a service offered by one center.

Fields:

- `id`: integer primary key.
- `washingCenterId`: foreign key to `WashingCenter`.
- `name`: service name.
- `description`: optional service description.
- `status`: `ServiceStatus`, defaulting to `ACTIVE`.
- `createdAt` and `updatedAt`.

Relationships:

- Many services belong to one center.
- One service has many `ServicePricing` rows.
- One service can be selected by many `Booking` rows.

Constraints and indexes:

- Unique `(washingCenterId, name)` prevents duplicate service names within a center.
- Index `(washingCenterId, status)` supports center service queries.
- Index `(washingCenterId, status, name)` supports active service search and sorting.

### ServicePricing

Stores the price and duration for one service and vehicle category.

Fields:

- `id`: integer primary key.
- `serviceId`: foreign key to `Service`.
- `vehicleCategory`: `VehicleCategory`.
- `price`: `DECIMAL(10,2)` to avoid floating-point currency errors.
- `durationMinutes`: whole-minute service duration.
- `createdAt` and `updatedAt`.

Relationships:

- Many `ServicePricing` rows belong to one `Service`.
- One pricing row can be selected by many `Booking` rows.

Constraints and indexes:

- Unique `(serviceId, vehicleCategory)` ensures only one price/duration per category for a
  service.
- The database stores a separate `ServicePricing` row for each category.
- Index on `vehicleCategory` supports category-specific queries.

The application must require `price > 0` and `durationMinutes > 0`. A service can have pricing
for any subset of the three vehicle categories.

### Booking

Stores a customer appointment and immutable booking-time snapshots.

Fields:

- `id`: integer primary key.
- `customerId`: foreign key to `User`.
- `washingCenterId`: foreign key to `WashingCenter`.
- `washBayId`: foreign key to `WashBay`.
- `serviceId`: foreign key to `Service`.
- `servicePricingId`: foreign key to `ServicePricing`.
- `bookingDate`: MySQL `DATE`.
- `startTime` and `endTime`: MySQL `DATETIME(3)` UTC timestamps.
- `vehicleCategory`: category snapshot.
- `vehicleRegistrationNumber`: registration number snapshot.
- `serviceName`: service name snapshot.
- `price`: price snapshot using `DECIMAL(10,2)`.
- `durationMinutes`: duration snapshot.
- `status`: `BookingStatus`, defaulting to `CONFIRMED`.
- `cancellationReason` and `cancelledAt`: optional cancellation details.
- `createdAt` and `updatedAt`.

Relationships:

- Many bookings belong to one customer.
- Many bookings belong to one center.
- Many bookings belong to one selected bay.
- Many bookings belong to one service.
- Many bookings belong to one selected service-pricing row.
- One booking can have many `BookingStatusHistory` rows.
- One booking can have one `Review`.

Constraints and indexes:

- Index `(customerId, createdAt)` supports customer booking history.
- Index `(washingCenterId, status, bookingDate)` supports center booking-day queries.
- Index `(washBayId, bookingDate, status, startTime, endTime)` supports availability and overlap
  checks.
- Index `(serviceId, status)` supports service reporting.
- Index on `servicePricingId` supports pricing-to-booking queries.

The booking copies service name, category, price, and duration. This preserves historical records
if the service or pricing is later changed. The application must verify that the selected bay,
service, and pricing all belong to the selected center.

The schema intentionally does not use a database exclusion constraint for interval overlap. MySQL
does not provide one. The booking service must use a transaction, lock the selected bay row, and
recheck active intervals before inserting. The index above supports that overlap query.

### Review

Stores one customer review for a completed booking.

Fields:

- `id`: integer primary key.
- `customerId`: foreign key to `User`.
- `washingCenterId`: foreign key to `WashingCenter`.
- `bookingId`: unique foreign key to `Booking`.
- `rating`: integer review rating.
- `comment`: optional review text.
- `createdAt` and `updatedAt`.

Relationships:

- Many reviews belong to one customer.
- Many reviews belong to one center.
- One review belongs to one booking.

Constraints and indexes:

- Unique `bookingId` ensures one review per booking.
- Index `(washingCenterId, createdAt)` supports center review lists.
- Index `(customerId, createdAt)` supports customer review history.

The application should accept only ratings from 1 to 5 and should only allow a review for a
completed booking made by the same customer at the same center.

### BookingStatusHistory

Stores every booking status change.

Fields:

- `id`: integer primary key.
- `bookingId`: foreign key to `Booking`.
- `changedById`: foreign key to `User`.
- `fromStatus`: optional previous status.
- `toStatus`: new status.
- `reason`: optional transition reason.
- `createdAt`: transition timestamp.

Relationships:

- Many history rows belong to one booking.
- Many history rows can be created by one user.

Constraints and indexes:

- Index `(bookingId, createdAt)` supports chronological booking history.
- Index `(changedById, createdAt)` supports administrative audit queries.

The `fromStatus` is nullable for the initial history row. Subsequent rows should record the
previous status. Status updates and history inserts must occur in the same transaction.

## Foreign key behavior

All relations use `onDelete: Restrict`. This prevents accidental deletion of an account, center,
service, bay, pricing row, booking, or status history while referenced by another record.

The application should deactivate records instead of deleting them:

- Users: set `isActive = false`.
- Centers: set status to `SUSPENDED`.
- Bays: set status to `INACTIVE` or `MAINTENANCE`.
- Services: set status to `INACTIVE`.
- Bookings: use status transitions rather than deletion.

This preserves historical records and avoids broken foreign-key relationships.

## Relationship rules

1. A `WashingCenter` belongs to exactly one `User` owner.
2. A `User` may own multiple centers.
3. A center may have multiple operating-hours rows, but only one row per day.
4. A center may have multiple bays.
5. A center may have multiple services.
6. A service may have one pricing row per vehicle category.
7. A booking belongs to one customer, center, bay, service, and selected pricing row.
8. A booking may have many status-history entries.
9. A booking may have at most one review.
10. A review is linked to the customer, center, and booking that it describes.

## Booking conflict and availability rules

The database supports the approved concurrency design with:

- `washBayId` on `Booking`.
- `bookingDate`, `startTime`, and `endTime`.
- `status`.
- A composite availability index on `(washBayId, bookingDate, status, startTime, endTime)`.

The application must treat `CONFIRMED` and `IN_PROGRESS` as active statuses. An overlap exists
when:

```text
existing.startTime < requestedEndTime
AND existing.endTime > requestedStartTime
```

The booking transaction should lock the selected `WashBay` row with `SELECT ... FOR UPDATE`, then
perform the overlap check and insert. This serializes booking writes for a bay and prevents two
concurrent requests from creating overlapping active bookings.

## Integrity rules enforced by the application

Prisma/MySQL does not enforce all domain rules in this schema. The application must enforce:

- `price > 0`.
- `durationMinutes > 0`.
- `startTime < endTime`.
- `bookingDate` matches the local center date.
- A selected bay, service, and pricing belong to the selected center.
- A service-pricing category matches the booking vehicle category.
- A center is `ACTIVE` before a new booking is created.
- A bay is `ACTIVE` before a new booking is created.
- A service is `ACTIVE` before a new booking is created.
- A review rating is from 1 to 5.
- A review is created only for a completed booking by the correct customer.
- Status transitions are valid and occur in a transaction.
- Cancelled bookings do not block availability.

These rules belong in backend services and should be covered by integration tests when APIs are
implemented.
