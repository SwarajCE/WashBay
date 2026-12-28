import { z } from 'zod'

import { isValidDateOnly } from '../utils/date-time.js'

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isValidDateOnly, 'Date is invalid.')

const ownerDashboardQuerySchema = z
  .object({
    centerId: z.coerce.number().int().positive().optional(),
    dateFrom: dateSchema.optional(),
    dateTo: dateSchema.optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.dateFrom !== undefined &&
      value.dateTo !== undefined &&
      value.dateFrom > value.dateTo
    ) {
      context.addIssue({
        code: 'custom',
        message: 'dateFrom cannot be after dateTo.',
        path: ['dateTo'],
      })
    }
  })

const adminDashboardQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    topLimit: z.coerce.number().int().positive().max(20).default(5),
  })
  .strict()

export type OwnerDashboardQueryInput = z.infer<typeof ownerDashboardQuerySchema>
export type AdminDashboardQueryInput = z.infer<typeof adminDashboardQuerySchema>

export function validateOwnerDashboardQuery(input: unknown): OwnerDashboardQueryInput {
  return ownerDashboardQuerySchema.parse(input)
}

export function validateAdminDashboardQuery(input: unknown): AdminDashboardQueryInput {
  return adminDashboardQuerySchema.parse(input)
}
