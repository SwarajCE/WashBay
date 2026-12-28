import type { HttpStatus } from './http-status.js'

export class ApplicationError extends Error {
  public readonly statusCode: HttpStatus
  public readonly code: string
  public readonly details?: unknown

  constructor(statusCode: HttpStatus, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApplicationError'
    this.statusCode = statusCode
    this.code = code

    if (details !== undefined) {
      this.details = details
    }
  }
}
