import { randomUUID } from 'node:crypto'

import type { NextFunction, Request, Response } from 'express'

const correlationIdPattern = /^[A-Za-z0-9-]{1,128}$/

export function correlationId(request: Request, response: Response, next: NextFunction): void {
  const providedId = request.get('x-correlation-id')
  const requestId =
    providedId !== undefined && correlationIdPattern.test(providedId) ? providedId : randomUUID()

  request.correlationId = requestId
  response.setHeader('x-correlation-id', requestId)
  next()
}
