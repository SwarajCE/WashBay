import 'dotenv/config'

import { z } from 'zod'

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z.string().regex(/^mysql:\/\/.+/, 'DATABASE_URL must use the MySQL protocol.'),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z
      .string()
      .regex(/^\d+(ms|s|m|h|d|w|y)$/, 'JWT_EXPIRES_IN is not a valid duration.')
      .default('15m'),
    REFRESH_TOKEN_EXPIRES_IN: z
      .string()
      .regex(/^\d+(ms|s|m|h|d|w|y)$/, 'REFRESH_TOKEN_EXPIRES_IN is not a valid duration.')
      .default('7d'),
    FRONTEND_URL: z
      .string()
      .url()
      .transform((url) => url.replace(/\/+$/, ''))
      .default('http://localhost:5173'),
    SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
    AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    REQUEST_BODY_LIMIT: z
      .string()
      .regex(/^\d+(kb|mb)$/, 'REQUEST_BODY_LIMIT must use kb or mb.')
      .default('1mb'),
  })
  .superRefine((value, context) => {
    if (/replace-with|change-me|example-secret|test-secret/i.test(value.JWT_SECRET)) {
      context.addIssue({
        code: 'custom',
        message: 'JWT_SECRET must be replaced with a real secret.',
        path: ['JWT_SECRET'],
      })
    }

    if (value.NODE_ENV === 'production' && value.JWT_SECRET.length < 64) {
      context.addIssue({
        code: 'custom',
        message: 'Production JWT_SECRET must be at least 64 characters.',
        path: ['JWT_SECRET'],
      })
    }
  })

export const env = environmentSchema.parse(process.env)
