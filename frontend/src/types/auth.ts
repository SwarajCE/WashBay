import { z } from 'zod'

export const userRoleSchema = z.enum(['CUSTOMER', 'CENTER_OWNER', 'ADMIN'])

export type UserRole = z.infer<typeof userRoleSchema>

export const authUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().email(),
  name: z.string(),
  phone: z.string().nullable(),
  role: userRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type AuthUser = z.infer<typeof authUserSchema>

export interface LoginInput {
  email: string
  password: string
}

export interface LoginResult {
  accessToken: string
  user: AuthUser
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}
