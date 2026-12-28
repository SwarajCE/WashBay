import type { NextFunction, Request, Response } from 'express'

export function requestLogger(request: Request, response: Response, next: NextFunction): void {
  request.startTime = Date.now()

  response.on('finish', () => {
    const durationMs = Date.now() - (request.startTime ?? Date.now())
    console.log(
      JSON.stringify({
        type: 'request',
        method: request.method,
        path: request.originalUrl,
        statusCode: response.statusCode,
        durationMs,
        requestId: request.correlationId,
      }),
    )
  })

  next()
}
