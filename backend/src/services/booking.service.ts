import type { BookingStatus, Role, VehicleCategory } from '@prisma/client'
import { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import {
  dateOnlyToUtc,
  formatDateOnly,
  getDayOfWeekForDate,
  localDateTimeToUtc,
  parseTime,
} from '../utils/date-time.js'
import { HttpStatus } from '../utils/http-status.js'
import type {
  BookingCreateInput,
  BookingListQueryInput,
  CancelBookingInput,
  OwnerBookingListQueryInput,
  OwnerStatusInput,
} from '../validators/booking.validator.js'

const bookingSelect = {
  id: true,
  customerId: true,
  washingCenterId: true,
  washBayId: true,
  serviceId: true,
  servicePricingId: true,
  bookingDate: true,
  startTime: true,
  endTime: true,
  vehicleCategory: true,
  vehicleRegistrationNumber: true,
  serviceName: true,
  price: true,
  durationMinutes: true,
  status: true,
  cancellationReason: true,
  cancelledAt: true,
  createdAt: true,
  updatedAt: true,
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
    },
  },
  washingCenter: {
    select: {
      id: true,
      name: true,
      city: true,
      state: true,
      timezone: true,
    },
  },
  washBay: {
    select: {
      id: true,
      name: true,
      status: true,
    },
  },
  service: {
    select: {
      id: true,
      name: true,
      status: true,
    },
  },
  statusHistory: {
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      reason: true,
      createdAt: true,
      changedBy: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
  },
} satisfies Prisma.BookingSelect

type BookingRecord = Prisma.BookingGetPayload<{
  select: typeof bookingSelect
}>

export interface BookingStatusHistoryDetails {
  id: number
  fromStatus: BookingStatus | null
  toStatus: BookingStatus
  reason: string | null
  createdAt: Date
  changedBy: {
    id: number
    name: string
    role: Role
  }
}

export interface BookingDetails {
  id: number
  customerId: number
  customer: {
    id: number
    name: string
    email: string
    phone: string | null
  }
  washingCenterId: number
  washingCenter: {
    id: number
    name: string
    city: string
    state: string
    timezone: string
  }
  washBayId: number
  washBay: {
    id: number
    name: string
    status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
  }
  serviceId: number
  service: {
    id: number
    name: string
    status: 'ACTIVE' | 'INACTIVE'
  }
  servicePricingId: number
  bookingDate: string
  startTime: Date
  endTime: Date
  vehicleCategory: VehicleCategory
  vehicleRegistrationNumber: string
  serviceName: string
  price: string
  durationMinutes: number
  status: BookingStatus
  cancellationReason: string | null
  cancelledAt: Date | null
  createdAt: Date
  updatedAt: Date
  statusHistory: BookingStatusHistoryDetails[]
}

export interface BookingPage {
  items: BookingDetails[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

function bookingNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'BOOKING_NOT_FOUND',
    'The requested booking was not found.',
  )
}

function centerNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

function centerInactive(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'CENTER_INACTIVE',
    'The selected washing center is not active.',
  )
}

function serviceNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'SERVICE_NOT_FOUND',
    'The requested service was not found.',
  )
}

function serviceInactive(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'SERVICE_INACTIVE',
    'The selected service is inactive.',
  )
}

function pricingNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'SERVICE_PRICING_NOT_FOUND',
    'The service does not have pricing for this vehicle category.',
  )
}

function bayNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'WASH_BAY_NOT_FOUND',
    'The requested wash bay was not found.',
  )
}

function bayUnavailable(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'WASH_BAY_UNAVAILABLE',
    'The selected wash bay is not available for booking.',
  )
}

function bookingConflict(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'BOOKING_CONFLICT',
    'The selected wash bay is not available for the requested time.',
  )
}

function invalidBookingWindow(): ApplicationError {
  return new ApplicationError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'BOOKING_OUTSIDE_OPERATING_HOURS',
    'The requested booking is outside the center operating hours.',
  )
}

function bookingInPast(): ApplicationError {
  return new ApplicationError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'BOOKING_IN_PAST',
    'A booking cannot start in the past.',
  )
}

function cancellationNotAllowed(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'CANCELLATION_NOT_ALLOWED',
    'This booking cannot be cancelled.',
  )
}

function invalidStatusTransition(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'INVALID_STATUS_TRANSITION',
    'This booking status transition is not allowed.',
  )
}

function mapBooking(record: BookingRecord): BookingDetails {
  return {
    id: record.id,
    customerId: record.customerId,
    customer: record.customer,
    washingCenterId: record.washingCenterId,
    washingCenter: record.washingCenter,
    washBayId: record.washBayId,
    washBay: record.washBay,
    serviceId: record.serviceId,
    service: record.service,
    servicePricingId: record.servicePricingId,
    bookingDate: formatDateOnly(record.bookingDate),
    startTime: record.startTime,
    endTime: record.endTime,
    vehicleCategory: record.vehicleCategory,
    vehicleRegistrationNumber: record.vehicleRegistrationNumber,
    serviceName: record.serviceName,
    price: record.price.toFixed(2),
    durationMinutes: record.durationMinutes,
    status: record.status,
    cancellationReason: record.cancellationReason,
    cancelledAt: record.cancelledAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    statusHistory: record.statusHistory.map((history) => ({
      id: history.id,
      fromStatus: history.fromStatus,
      toStatus: history.toStatus,
      reason: history.reason,
      createdAt: history.createdAt,
      changedBy: history.changedBy,
    })),
  }
}

function timeToMinutes(value: Date): number {
  return value.getUTCHours() * 60 + value.getUTCMinutes()
}

function getBookingWindow(
  date: string,
  startTime: string,
  durationMinutes: number,
  timeZone: string,
): {
  startAt: Date
  endAt: Date
  startMinutes: number
  endMinutes: number
} {
  const startParts = parseTime(startTime)
  const startMinutes = startParts.hour * 60 + startParts.minute
  const endMinutes = startMinutes + durationMinutes
  const endHour = Math.floor(endMinutes / 60)
  const endMinute = endMinutes % 60
  const endTime = `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}`

  return {
    startAt: localDateTimeToUtc(date, startTime, timeZone),
    endAt: localDateTimeToUtc(date, endTime, timeZone),
    startMinutes,
    endMinutes,
  }
}

async function getCustomerBooking(customerId: number, bookingId: number): Promise<BookingDetails> {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      customerId,
    },
    select: bookingSelect,
  })

  if (booking === null) {
    throw bookingNotFound()
  }

  return mapBooking(booking)
}

async function getOwnerBooking(ownerId: number, bookingId: number): Promise<BookingDetails> {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      washingCenter: {
        ownerId,
      },
    },
    select: bookingSelect,
  })

  if (booking === null) {
    throw bookingNotFound()
  }

  return mapBooking(booking)
}

export async function createBooking(
  customerId: number,
  input: BookingCreateInput,
): Promise<BookingDetails> {
  const bookingId = await prisma.$transaction(
    async (transaction) => {
      const lockedBayRows = await transaction.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM \`WashBay\` WHERE id = ${input.washBayId} FOR UPDATE
      `

      if (lockedBayRows.length !== 1) {
        throw bayNotFound()
      }

      const bay = await transaction.washBay.findUnique({
        where: { id: input.washBayId },
        select: {
          id: true,
          washingCenterId: true,
          status: true,
        },
      })

      if (bay === null || bay.washingCenterId !== input.centerId) {
        throw bayNotFound()
      }

      if (bay.status !== 'ACTIVE') {
        throw bayUnavailable()
      }

      const center = await transaction.washingCenter.findUnique({
        where: { id: input.centerId },
        select: {
          id: true,
          status: true,
          timezone: true,
        },
      })

      if (center === null) {
        throw centerNotFound()
      }

      if (center.status !== 'ACTIVE') {
        throw centerInactive()
      }

      const service = await transaction.service.findFirst({
        where: {
          id: input.serviceId,
          washingCenterId: input.centerId,
        },
        select: {
          id: true,
          name: true,
          status: true,
          pricings: {
            where: {
              vehicleCategory: input.vehicleType,
            },
            select: {
              id: true,
              price: true,
              durationMinutes: true,
            },
          },
        },
      })

      if (service === null) {
        throw serviceNotFound()
      }

      if (service.status !== 'ACTIVE') {
        throw serviceInactive()
      }

      const pricing = service.pricings[0]
      if (pricing === undefined) {
        throw pricingNotFound()
      }

      const dayOfWeek = getDayOfWeekForDate(input.date)
      const operatingHours = await transaction.operatingHours.findUnique({
        where: {
          washingCenterId_dayOfWeek: {
            washingCenterId: input.centerId,
            dayOfWeek,
          },
        },
      })

      if (
        operatingHours === null ||
        operatingHours.isClosed ||
        operatingHours.openTime === null ||
        operatingHours.closeTime === null
      ) {
        throw invalidBookingWindow()
      }

      const bookingWindow = getBookingWindow(
        input.date,
        input.startTime,
        pricing.durationMinutes,
        center.timezone,
      )

      const openMinutes = timeToMinutes(operatingHours.openTime)
      const closeMinutes = timeToMinutes(operatingHours.closeTime)

      if (
        bookingWindow.startMinutes < openMinutes ||
        bookingWindow.endMinutes > closeMinutes ||
        bookingWindow.startAt.getTime() <= Date.now()
      ) {
        if (bookingWindow.startAt.getTime() <= Date.now()) {
          throw bookingInPast()
        }
        throw invalidBookingWindow()
      }

      const conflict = await transaction.booking.findFirst({
        where: {
          washBayId: input.washBayId,
          bookingDate: dateOnlyToUtc(input.date),
          status: {
            in: ['CONFIRMED', 'IN_PROGRESS'],
          },
          startTime: {
            lt: bookingWindow.endAt,
          },
          endTime: {
            gt: bookingWindow.startAt,
          },
        },
        select: {
          id: true,
        },
      })

      if (conflict !== null) {
        throw bookingConflict()
      }

      const booking = await transaction.booking.create({
        data: {
          customerId,
          washingCenterId: input.centerId,
          washBayId: input.washBayId,
          serviceId: input.serviceId,
          servicePricingId: pricing.id,
          bookingDate: dateOnlyToUtc(input.date),
          startTime: bookingWindow.startAt,
          endTime: bookingWindow.endAt,
          vehicleCategory: input.vehicleType,
          vehicleRegistrationNumber: input.vehicleRegistrationNumber,
          serviceName: service.name,
          price: pricing.price,
          durationMinutes: pricing.durationMinutes,
          status: 'CONFIRMED',
        },
        select: {
          id: true,
        },
      })

      await transaction.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          changedById: customerId,
          fromStatus: null,
          toStatus: 'CONFIRMED',
          reason: 'Booking created',
        },
      })

      return booking.id
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5_000,
      timeout: 10_000,
    },
  )

  return getCustomerBooking(customerId, bookingId)
}

function buildCustomerBookingWhere(
  customerId: number,
  input: BookingListQueryInput,
): Prisma.BookingWhereInput {
  const where: Prisma.BookingWhereInput = {
    customerId,
  }

  if (input.status !== undefined) {
    where.status = input.status
  }

  if (input.date !== undefined) {
    where.bookingDate = dateOnlyToUtc(input.date)
  }

  return where
}

export async function listCustomerBookings(
  customerId: number,
  input: BookingListQueryInput,
): Promise<BookingPage> {
  const where = buildCustomerBookingWhere(customerId, input)
  const [totalItems, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      select: bookingSelect,
      orderBy: {
        createdAt: 'desc',
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
  ])

  return {
    items: bookings.map(mapBooking),
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  }
}

export async function getCustomerBookingDetails(
  customerId: number,
  bookingId: number,
): Promise<BookingDetails> {
  return getCustomerBooking(customerId, bookingId)
}

export async function cancelCustomerBooking(
  customerId: number,
  bookingId: number,
  input: CancelBookingInput,
): Promise<BookingDetails> {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      customerId,
    },
    select: {
      id: true,
      status: true,
      startTime: true,
    },
  })

  if (booking === null) {
    throw bookingNotFound()
  }

  if (
    booking.status !== 'CONFIRMED' ||
    booking.startTime.getTime() <= Date.now() + 30 * 60 * 1000
  ) {
    throw cancellationNotAllowed()
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.booking.update({
      where: { id: booking.id },
      data: {
        status: 'CANCELLED',
        cancellationReason: input.reason ?? null,
        cancelledAt: new Date(),
      },
    })

    await transaction.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        changedById: customerId,
        fromStatus: 'CONFIRMED',
        toStatus: 'CANCELLED',
        reason: input.reason ?? 'Booking cancelled by customer',
      },
    })
  })

  return getCustomerBooking(customerId, bookingId)
}

function buildOwnerBookingWhere(
  centerIds: number[],
  input: OwnerBookingListQueryInput,
): Prisma.BookingWhereInput {
  const where: Prisma.BookingWhereInput = {
    washingCenterId: {
      in: centerIds,
    },
  }

  if (input.status !== undefined) {
    where.status = input.status
  }

  if (input.date !== undefined) {
    where.bookingDate = dateOnlyToUtc(input.date)
  }

  if (input.serviceId !== undefined) {
    where.serviceId = input.serviceId
  }

  if (input.vehicleType !== undefined) {
    where.vehicleCategory = input.vehicleType
  }

  return where
}

export async function listOwnerBookings(
  ownerId: number,
  input: OwnerBookingListQueryInput,
): Promise<BookingPage> {
  const centers = await prisma.washingCenter.findMany({
    where: { ownerId },
    select: { id: true },
  })
  const centerIds = centers.map((center) => center.id)

  if (centerIds.length === 0) {
    return {
      items: [],
      pagination: {
        page: input.page,
        limit: input.limit,
        totalItems: 0,
        totalPages: 0,
      },
    }
  }

  const where = buildOwnerBookingWhere(centerIds, input)
  const [totalItems, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      select: bookingSelect,
      orderBy: {
        createdAt: 'desc',
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
  ])

  return {
    items: bookings.map(mapBooking),
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  }
}

export async function getOwnerBookingDetails(
  ownerId: number,
  bookingId: number,
): Promise<BookingDetails> {
  return getOwnerBooking(ownerId, bookingId)
}

export async function updateOwnerBookingStatus(
  ownerId: number,
  bookingId: number,
  input: OwnerStatusInput,
): Promise<BookingDetails> {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      washingCenter: {
        ownerId,
      },
    },
    select: {
      id: true,
      status: true,
    },
  })

  if (booking === null) {
    throw bookingNotFound()
  }

  const transitionAllowed =
    (booking.status === 'CONFIRMED' &&
      (input.status === 'IN_PROGRESS' || input.status === 'CANCELLED')) ||
    (booking.status === 'IN_PROGRESS' && input.status === 'COMPLETED')

  if (!transitionAllowed) {
    throw invalidStatusTransition()
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.booking.update({
      where: { id: booking.id },
      data:
        input.status === 'CANCELLED'
          ? {
              status: input.status,
              cancellationReason: input.reason ?? null,
              cancelledAt: new Date(),
            }
          : {
              status: input.status,
            },
    })

    await transaction.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        changedById: ownerId,
        fromStatus: booking.status,
        toStatus: input.status,
        reason: input.reason ?? 'Booking status updated by owner',
      },
    })
  })

  return getOwnerBooking(ownerId, bookingId)
}
