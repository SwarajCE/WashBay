import type { RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'

import { env } from '../config/env.js'
import { sendError } from '../utils/api-response.js'
import { HttpStatus } from '../utils/http-status.js'

interface AuthRateLimitOptions {
  windowMs?: number
  limit?: number
}

export function createAuthRateLimiter(options: AuthRateLimitOptions = {}): RequestHandler {
  return rateLimit({
    windowMs: options.windowMs ?? env.AUTH_RATE_LIMIT_WINDOW_MS,
    limit: options.limit ?? env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (request, response) => {
      sendError(
        response,
        HttpStatus.TOO_MANY_REQUESTS,
        'TOO_MANY_REQUESTS',
        'Too many authentication attempts. Please try again later.',
        request.correlationId,
      )
    },
  })
}

export const authRateLimiter = createAuthRateLimiter()
