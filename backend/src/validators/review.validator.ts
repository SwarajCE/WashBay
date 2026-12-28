import { z } from 'zod'

const reviewCreateSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    feedback: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()

const publicReviewQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
  })
  .strict()

export type ReviewCreateInput = z.infer<typeof reviewCreateSchema>
export type PublicReviewQueryInput = z.infer<typeof publicReviewQuerySchema>

export function validateReviewCreate(input: unknown): ReviewCreateInput {
  return reviewCreateSchema.parse(input)
}

export function validatePublicReviewQuery(input: unknown): PublicReviewQueryInput {
  return publicReviewQuerySchema.parse(input)
}
