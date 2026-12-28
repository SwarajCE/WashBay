import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express'

import { env } from '../config/env.js'
import { sendError } from '../utils/api-response.js'
import { ApplicationError } from '../utils/application-error.js'
import { mapToApplicationError } from '../utils/error-mapper.js'
import { HttpStatus } from '../utils/http-status.js'

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request: Request,
  response: Response,
  _next: NextFunction,
) => {
  void _next

  const applicationError = mapToApplicationError(error)
  const requestId = request.correlationId

  if (
    applicationError.statusCode === HttpStatus.INTERNAL_SERVER_ERROR &&
    !(error instanceof ApplicationError)
  ) {
    if (env.NODE_ENV === 'production') {
      console.error(
        JSON.stringify({
          type: 'unhandled_error',
          requestId,
          name: error instanceof Error ? error.name : 'UnknownError',
        }),
      )
    } else {
      console.error('Unhandled application error', error)
    }
  }

  sendError(
    response,
    applicationError.statusCode,
    applicationError.code,
    applicationError.message,
    requestId,
    applicationError.details,
  )
}
