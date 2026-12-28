import { BookingStatus, VehicleCategory } from '@prisma/client'
import { z } from 'zod'

import { isValidDateOnly } from '../utils/date-time.js'

const positiveIdSchema = z.coerce.number().int().positive()

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isValidDateOnly, 'Date is invalid.')

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must use 24-hour HH:mm format.')

const bookingCreateSchema = z
  .object({
    centerId: positiveIdSchema,
    serviceId: positiveIdSchema,
    washBayId: positiveIdSchema,
    vehicleType: z.enum(VehicleCategory),
    vehicleRegistrationNumber: z
      .string()
      .trim()
      .toUpperCase()
      .min(2)
      .max(20)
      .regex(/^[A-Z0-9 -]+$/, 'Vehicle registration number contains invalid characters.'),
    date: dateSchema,
    startTime: timeSchema,
  })
  .strict()

const bookingListQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    status: z.enum(BookingStatus).optional(),
    date: dateSchema.optional(),
  })
  .strict()

const ownerBookingListQuerySchema = bookingListQuerySchema
  .extend({
    serviceId: positiveIdSchema.optional(),
    vehicleType: z.enum(VehicleCategory).optional(),
  })
  .strict()

const cancelBookingSchema = z
  .object({
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict()

const ownerStatusSchema = z
  .object({
    status: z.enum(['IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict()

const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'ID is too large.')

export type BookingCreateInput = z.infer<typeof bookingCreateSchema>
export type BookingListQueryInput = z.infer<typeof bookingListQuerySchema>
export type OwnerBookingListQueryInput = z.infer<typeof ownerBookingListQuerySchema>
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>
export type OwnerStatusInput = z.infer<typeof ownerStatusSchema>

export function validateBookingCreate(input: unknown): BookingCreateInput {
  return bookingCreateSchema.parse(input)
}

export function validateBookingListQuery(input: unknown): BookingListQueryInput {
  return bookingListQuerySchema.parse(input)
}

export function validateOwnerBookingListQuery(input: unknown): OwnerBookingListQueryInput {
  return ownerBookingListQuerySchema.parse(input)
}

export function validateCancelBooking(input: unknown): CancelBookingInput {
  return cancelBookingSchema.parse(input)
}

export function validateOwnerStatus(input: unknown): OwnerStatusInput {
  return ownerStatusSchema.parse(input)
}

export function validateBookingId(input: unknown): number {
  return idSchema.parse(input)
}
