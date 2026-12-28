import type { NextFunction, Request, Response } from 'express'

import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'

export function notFound(request: Request, _response: Response, next: NextFunction): void {
  next(
    new ApplicationError(
      HttpStatus.NOT_FOUND,
      'ROUTE_NOT_FOUND',
      `Route not found: ${request.method} ${request.originalUrl}`,
    ),
  )
}
