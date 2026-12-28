import { DayOfWeek, VehicleCategory } from '@prisma/client'
import { z } from 'zod'

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Operating time must use 24-hour HH:mm format.')

const publicCenterQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().trim().min(1).max(100).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    location: z.string().trim().min(1).max(100).optional(),
    vehicleCategory: z.enum(VehicleCategory).optional(),
    serviceId: z.coerce.number().int().positive().optional(),
    serviceName: z.string().trim().min(1).max(100).optional(),
    operatingDay: z.enum(DayOfWeek).optional(),
    operatingTime: timeSchema.optional(),
    sort: z.enum(['name_asc', 'name_desc', 'price_asc', 'price_desc']).default('name_asc'),
  })
  .strict()

const centerIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Center ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'Center ID is too large.')

export type PublicCenterQueryInput = z.infer<typeof publicCenterQuerySchema>

export function validatePublicCenterQuery(input: unknown): PublicCenterQueryInput {
  return publicCenterQuerySchema.parse(input)
}

export function validateCenterId(input: unknown): number {
  return centerIdSchema.parse(input)
}
