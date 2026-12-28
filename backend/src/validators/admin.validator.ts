import { BookingStatus, CenterStatus, Role } from '@prisma/client'
import { z } from 'zod'

import { isValidDateOnly } from '../utils/date-time.js'

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isValidDateOnly, 'Date is invalid.')

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
})

const adminUserQuerySchema = paginationSchema
  .extend({
    role: z.enum(Role).optional(),
    search: z.string().trim().min(1).max(100).optional(),
  })
  .strict()

const adminCenterQuerySchema = paginationSchema
  .extend({
    status: z.enum(CenterStatus).optional(),
    search: z.string().trim().min(1).max(100).optional(),
  })
  .strict()

const adminBookingQuerySchema = paginationSchema
  .extend({
    status: z.enum(BookingStatus).optional(),
    date: dateSchema.optional(),
  })
  .strict()

const userStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict()

const centerStatusSchema = z
  .object({
    status: z.enum(['ACTIVE', 'SUSPENDED']),
  })
  .strict()

const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'ID is too large.')

export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>
export type AdminCenterQueryInput = z.infer<typeof adminCenterQuerySchema>
export type AdminBookingQueryInput = z.infer<typeof adminBookingQuerySchema>
export type UserStatusInput = z.infer<typeof userStatusSchema>
export type AdminCenterStatusInput = z.infer<typeof centerStatusSchema>

export function validateAdminUserQuery(input: unknown): AdminUserQueryInput {
  return adminUserQuerySchema.parse(input)
}

export function validateAdminCenterQuery(input: unknown): AdminCenterQueryInput {
  return adminCenterQuerySchema.parse(input)
}

export function validateAdminBookingQuery(input: unknown): AdminBookingQueryInput {
  return adminBookingQuerySchema.parse(input)
}

export function validateUserStatus(input: unknown): UserStatusInput {
  return userStatusSchema.parse(input)
}

export function validateAdminCenterStatus(input: unknown): AdminCenterStatusInput {
  return centerStatusSchema.parse(input)
}

export function validateId(input: unknown): number {
  return idSchema.parse(input)
}
