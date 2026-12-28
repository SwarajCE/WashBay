import { VehicleCategory } from '@prisma/client'
import { z } from 'zod'

const serviceCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

const serviceUpdateSchema = z
  .object({
    description: z.string().trim().max(500).nullable(),
  })
  .strict()

const serviceStatusSchema = z
  .object({
    status: z.enum(['ACTIVE', 'INACTIVE']),
  })
  .strict()

const pricingSchema = z
  .object({
    vehicleCategory: z.enum(VehicleCategory),
    price: z
      .number()
      .finite()
      .positive()
      .max(99999999.99)
      .refine((price) => Number.isInteger(price * 100), 'Price can have at most two decimals.'),
    durationMinutes: z.number().int().positive().max(1440),
  })
  .strict()

const pricingListSchema = z
  .array(pricingSchema)
  .min(1, 'At least one category pricing is required.')
  .max(3, 'A service can have at most one entry per category.')
  .superRefine((entries, context) => {
    const categories = new Set<VehicleCategory>()

    for (const [index, entry] of entries.entries()) {
      if (categories.has(entry.vehicleCategory)) {
        context.addIssue({
          code: 'custom',
          message: 'A vehicle category can only appear once.',
          path: [index, 'vehicleCategory'],
        })
      }
      categories.add(entry.vehicleCategory)
    }
  })

const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'ID is too large.')

export type ServiceCreateInput = z.infer<typeof serviceCreateSchema>
export type ServiceUpdateInput = z.infer<typeof serviceUpdateSchema>
export type ServiceStatusInput = z.infer<typeof serviceStatusSchema>
export type ServicePricingInput = z.infer<typeof pricingListSchema>

export function validateServiceCreate(input: unknown): ServiceCreateInput {
  return serviceCreateSchema.parse(input)
}

export function validateServiceUpdate(input: unknown): ServiceUpdateInput {
  return serviceUpdateSchema.parse(input)
}

export function validateServiceStatus(input: unknown): ServiceStatusInput {
  return serviceStatusSchema.parse(input)
}

export function validateServicePricing(input: unknown): ServicePricingInput {
  return pricingListSchema.parse(input)
}

export function validateCenterId(input: unknown): number {
  return idSchema.parse(input)
}

export function validateServiceId(input: unknown): number {
  return idSchema.parse(input)
}
