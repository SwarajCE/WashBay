import { z } from 'zod'

const bayCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(50).optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()

const bayStatusSchema = z
  .object({
    status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE']),
  })
  .strict()

const centerIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Center ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'Center ID is too large.')

const bayIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Bay ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'Bay ID is too large.')

export type BayCreateInput = z.infer<typeof bayCreateSchema>
export type BayStatusInput = z.infer<typeof bayStatusSchema>

export function validateBayCreate(input: unknown): BayCreateInput {
  return bayCreateSchema.parse(input)
}

export function validateBayStatus(input: unknown): BayStatusInput {
  return bayStatusSchema.parse(input)
}

export function validateCenterId(input: unknown): number {
  return centerIdSchema.parse(input)
}

export function validateBayId(input: unknown): number {
  return bayIdSchema.parse(input)
}
