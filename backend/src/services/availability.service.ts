import type { VehicleCategory } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { dateOnlyToUtc, getDayOfWeekForDate, localDateTimeToUtc } from '../utils/date-time.js'
import { HttpStatus } from '../utils/http-status.js'
import type { AvailabilityQueryInput } from '../validators/availability.validator.js'

export interface AvailabilitySlot {
  startTime: string
  endTime: string
  available: true
}

export interface BayAvailability {
  bayId: number
  bayName: string
  slots: AvailabilitySlot[]
}

export interface AvailabilityResult {
  centerId: number
  date: string
  serviceId: number
  vehicleType: VehicleCategory
  price: string
  durationMinutes: number
  bays: BayAvailability[]
}

function centerNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

function serviceNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'SERVICE_NOT_FOUND',
    'The requested service was not found.',
  )
}

function inactiveService(): ApplicationError {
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

function timeToMinutes(value: Date): number {
  return value.getUTCHours() * 60 + value.getUTCMinutes()
}

function overlaps(
  startTime: Date,
  endTime: Date,
  booking: { startTime: Date; endTime: Date },
): boolean {
  return booking.startTime < endTime && booking.endTime > startTime
}

export async function getAvailability(input: AvailabilityQueryInput): Promise<AvailabilityResult> {
  const center = await prisma.washingCenter.findUnique({
    where: { id: input.centerId },
    select: {
      id: true,
      status: true,
      timezone: true,
    },
  })

  if (center === null || center.status !== 'ACTIVE') {
    throw centerNotFound()
  }

  const service = await prisma.service.findFirst({
    where: {
      id: input.serviceId,
      washingCenterId: input.centerId,
    },
    select: {
      id: true,
      status: true,
      pricings: {
        where: {
          vehicleCategory: input.vehicleType,
        },
        select: {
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
    throw inactiveService()
  }

  const pricing = service.pricings[0]
  if (pricing === undefined) {
    throw pricingNotFound()
  }

  const dayOfWeek = getDayOfWeekForDate(input.date)
  const operatingHours = await prisma.operatingHours.findUnique({
    where: {
      washingCenterId_dayOfWeek: {
        washingCenterId: input.centerId,
        dayOfWeek,
      },
    },
  })

  const activeBays = await prisma.washBay.findMany({
    where: {
      washingCenterId: input.centerId,
      status: 'ACTIVE',
    },
    select: {
      id: true,
      name: true,
    },
    orderBy: {
      id: 'asc',
    },
  })

  const bookingDate = dateOnlyToUtc(input.date)
  const activeBookings = await prisma.booking.findMany({
    where: {
      washingCenterId: input.centerId,
      bookingDate,
      status: {
        in: ['CONFIRMED', 'IN_PROGRESS'],
      },
    },
    select: {
      washBayId: true,
      startTime: true,
      endTime: true,
    },
  })

  const bookingsByBay = new Map<number, Array<{ startTime: Date; endTime: Date }>>()
  for (const booking of activeBookings) {
    const bayBookings = bookingsByBay.get(booking.washBayId) ?? []
    bayBookings.push({
      startTime: booking.startTime,
      endTime: booking.endTime,
    })
    bookingsByBay.set(booking.washBayId, bayBookings)
  }

  const bays: BayAvailability[] = activeBays.map((bay) => ({
    bayId: bay.id,
    bayName: bay.name,
    slots: [],
  }))

  if (
    operatingHours === null ||
    operatingHours.isClosed ||
    operatingHours.openTime === null ||
    operatingHours.closeTime === null
  ) {
    return {
      centerId: input.centerId,
      date: input.date,
      serviceId: input.serviceId,
      vehicleType: input.vehicleType,
      price: pricing.price.toFixed(2),
      durationMinutes: pricing.durationMinutes,
      bays,
    }
  }

  const openMinutes = timeToMinutes(operatingHours.openTime)
  const closeMinutes = timeToMinutes(operatingHours.closeTime)
  const now = Date.now()

  for (const bay of bays) {
    const bayBookings = bookingsByBay.get(bay.bayId) ?? []

    for (
      let slotStartMinutes = openMinutes;
      slotStartMinutes + pricing.durationMinutes <= closeMinutes;
      slotStartMinutes += pricing.durationMinutes
    ) {
      const startTime = `${Math.floor(slotStartMinutes / 60)
        .toString()
        .padStart(2, '0')}:${(slotStartMinutes % 60).toString().padStart(2, '0')}`
      const endMinutes = slotStartMinutes + pricing.durationMinutes
      const endTime = `${Math.floor(endMinutes / 60)
        .toString()
        .padStart(2, '0')}:${(endMinutes % 60).toString().padStart(2, '0')}`

      const startAt = localDateTimeToUtc(input.date, startTime, center.timezone)
      const endAt = localDateTimeToUtc(input.date, endTime, center.timezone)

      if (startAt.getTime() <= now) {
        continue
      }

      const hasConflict = bayBookings.some((booking) => overlaps(startAt, endAt, booking))
      if (!hasConflict) {
        bay.slots.push({
          startTime,
          endTime,
          available: true,
        })
      }
    }
  }

  return {
    centerId: input.centerId,
    date: input.date,
    serviceId: input.serviceId,
    vehicleType: input.vehicleType,
    price: pricing.price.toFixed(2),
    durationMinutes: pricing.durationMinutes,
    bays,
  }
}
