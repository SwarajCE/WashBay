import { VehicleCategory } from '@prisma/client'
import { z } from 'zod'

import { isValidDateOnly } from '../utils/date-time.js'

const positiveIdSchema = z.coerce.number().int().positive()

const availabilityQuerySchema = z
  .object({
    centerId: positiveIdSchema,
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isValidDateOnly, 'Date is invalid.'),
    serviceId: positiveIdSchema,
    vehicleType: z.enum(VehicleCategory),
  })
  .strict()

export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>

export function validateAvailabilityQuery(input: unknown): AvailabilityQueryInput {
  return availabilityQuerySchema.parse(input)
}
