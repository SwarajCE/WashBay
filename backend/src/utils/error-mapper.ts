import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'

import { ApplicationError } from './application-error.js'
import { HttpStatus } from './http-status.js'

interface ValidationIssue {
  code: string
  path: string[]
  message: string
}

function isJsonParseError(error: unknown): error is SyntaxError & { status: number } {
  return (
    error instanceof SyntaxError &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status === 400
  )
}

function isPayloadTooLargeError(error: unknown): error is Error & { type: string; status: number } {
  return (
    error instanceof Error &&
    'type' in error &&
    error.type === 'entity.too.large' &&
    'status' in error &&
    error.status === 413
  )
}

function mapZodError(error: ZodError): ApplicationError {
  const details: ValidationIssue[] = error.issues.map((issue) => ({
    code: issue.code,
    path: issue.path.map(String),
    message: issue.message,
  }))

  return new ApplicationError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'VALIDATION_ERROR',
    'Request validation failed.',
    details,
  )
}

function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): ApplicationError {
  switch (error.code) {
    case 'P2002':
      return new ApplicationError(
        HttpStatus.CONFLICT,
        'RESOURCE_CONFLICT',
        'A record with the provided unique value already exists.',
      )
    case 'P2003':
    case 'P2014':
      return new ApplicationError(
        HttpStatus.CONFLICT,
        'RELATION_CONFLICT',
        'The requested operation conflicts with a related record.',
      )
    case 'P2025':
    case 'P2018':
    case 'P2001':
      return new ApplicationError(
        HttpStatus.NOT_FOUND,
        'RESOURCE_NOT_FOUND',
        'The requested resource was not found.',
      )
    case 'P2000':
      return new ApplicationError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'INVALID_DATABASE_VALUE',
        'The provided value is invalid for this resource.',
      )
    case 'P1000':
    case 'P1001':
    case 'P1002':
    case 'P1011':
    case 'P1012':
    case 'P1017':
      return new ApplicationError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'DATABASE_UNAVAILABLE',
        'The database service is temporarily unavailable.',
      )
    case 'P2021':
    case 'P2022':
      return new ApplicationError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'DATABASE_SCHEMA_ERROR',
        'The database schema is not available.',
      )
    default:
      return new ApplicationError(
        HttpStatus.INTERNAL_SERVER_ERROR,
        'DATABASE_ERROR',
        'A database operation failed.',
      )
  }
}

export function mapToApplicationError(error: unknown): ApplicationError {
  if (error instanceof ApplicationError) {
    return error
  }

  if (error instanceof ZodError) {
    return mapZodError(error)
  }

  if (isJsonParseError(error)) {
    return new ApplicationError(
      HttpStatus.BAD_REQUEST,
      'INVALID_JSON',
      'Request body contains invalid JSON.',
    )
  }

  if (isPayloadTooLargeError(error)) {
    return new ApplicationError(
      HttpStatus.REQUEST_TOO_LARGE,
      'REQUEST_TOO_LARGE',
      'Request body is too large.',
    )
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return mapPrismaError(error)
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return new ApplicationError(
      HttpStatus.INTERNAL_SERVER_ERROR,
      'DATABASE_UNAVAILABLE',
      'The database service is temporarily unavailable.',
    )
  }

  if (
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientRustPanicError ||
    error instanceof Prisma.PrismaClientValidationError
  ) {
    return new ApplicationError(
      HttpStatus.INTERNAL_SERVER_ERROR,
      'DATABASE_ERROR',
      'A database operation failed.',
    )
  }

  return new ApplicationError(
    HttpStatus.INTERNAL_SERVER_ERROR,
    'INTERNAL_SERVER_ERROR',
    'An unexpected error occurred.',
  )
}
