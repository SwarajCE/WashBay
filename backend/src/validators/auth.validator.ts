import { z } from 'zod'

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be at most 72 characters.')
  .regex(/[a-z]/, 'Password must contain a lowercase letter.')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter.')
  .regex(/[0-9]/, 'Password must contain a number.')
  .regex(/[^A-Za-z0-9]/, 'Password must contain a special character.')

const registrationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must be at most 100 characters.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Email address is invalid.')
      .max(191, 'Email address is too long.'),
    password: passwordSchema,
  })
  .strict()

export type RegistrationInput = z.infer<typeof registrationSchema>

export function validateRegistration(input: unknown): RegistrationInput {
  return registrationSchema.parse(input)
}

const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Email address is invalid.')
      .max(191, 'Email address is too long.'),
    password: z
      .string()
      .min(1, 'Password is required.')
      .max(72, 'Password must be at most 72 characters.'),
  })
  .strict()

export type LoginInput = z.infer<typeof loginSchema>

export function validateLogin(input: unknown): LoginInput {
  return loginSchema.parse(input)
}
