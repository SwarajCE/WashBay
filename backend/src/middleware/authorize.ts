import type { Role } from '@prisma/client'
import type { NextFunction, Request, RequestHandler, Response } from 'express'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'

function authenticationRequired(): ApplicationError {
  return new ApplicationError(
    HttpStatus.UNAUTHORIZED,
    'AUTHENTICATION_REQUIRED',
    'Authentication is required.',
  )
}

function forbidden(): ApplicationError {
  return new ApplicationError(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN',
    'You do not have permission to access this resource.',
  )
}

function resourceNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'RESOURCE_NOT_FOUND',
    'The requested resource was not found.',
  )
}

function invalidResourceId(): ApplicationError {
  return new ApplicationError(
    HttpStatus.BAD_REQUEST,
    'INVALID_RESOURCE_ID',
    'The resource identifier is invalid.',
  )
}

function parseResourceId(value: unknown): number {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw invalidResourceId()
  }

  const resourceId = Number(value)

  if (!Number.isSafeInteger(resourceId)) {
    throw invalidResourceId()
  }

  return resourceId
}

function getAuthenticatedUser(request: Request): {
  id: number
  role: Role
} {
  if (request.authenticatedUser === undefined) {
    throw authenticationRequired()
  }

  return request.authenticatedUser
}

export function authorizeRoles(...allowedRoles: Role[]): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const authenticatedUser = getAuthenticatedUser(request)

    if (!allowedRoles.includes(authenticatedUser.role)) {
      next(forbidden())
      return
    }

    next()
  }
}

export function authorizeCenterOwnership(centerIdParam = 'centerId'): RequestHandler {
  return asyncHandler(async (request: Request, _response: Response, next: NextFunction) => {
    const authenticatedUser = getAuthenticatedUser(request)
    const centerId = parseResourceId(request.params[centerIdParam])

    const center = await prisma.washingCenter.findUnique({
      where: { id: centerId },
      select: { ownerId: true },
    })

    if (center === null) {
      throw resourceNotFound()
    }

    if (authenticatedUser.role === 'ADMIN') {
      next()
      return
    }

    if (authenticatedUser.role !== 'CENTER_OWNER') {
      throw forbidden()
    }

    if (center.ownerId !== authenticatedUser.id) {
      throw forbidden()
    }

    next()
  })
}

export function authorizeBookingOwnership(bookingIdParam = 'bookingId'): RequestHandler {
  return asyncHandler(async (request: Request, _response: Response, next: NextFunction) => {
    const authenticatedUser = getAuthenticatedUser(request)
    const bookingId = parseResourceId(request.params[bookingIdParam])

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select:
        authenticatedUser.role === 'CUSTOMER'
          ? { customerId: true }
          : authenticatedUser.role === 'CENTER_OWNER'
            ? {
                washingCenter: {
                  select: { ownerId: true },
                },
              }
            : {
                customerId: true,
                washingCenter: {
                  select: { ownerId: true },
                },
              },
    })

    if (booking === null) {
      throw resourceNotFound()
    }

    if (authenticatedUser.role === 'ADMIN') {
      next()
      return
    }

    const ownsResource =
      authenticatedUser.role === 'CUSTOMER'
        ? 'customerId' in booking && booking.customerId === authenticatedUser.id
        : 'washingCenter' in booking && booking.washingCenter.ownerId === authenticatedUser.id

    if (!ownsResource) {
      throw forbidden()
    }

    next()
  })
}

export function authorizeUserOwnership(userIdParam = 'userId'): RequestHandler {
  return asyncHandler(async (request: Request, _response: Response, next: NextFunction) => {
    const authenticatedUser = getAuthenticatedUser(request)
    const targetUserId = parseResourceId(request.params[userIdParam])

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    })

    if (targetUser === null) {
      throw resourceNotFound()
    }

    if (authenticatedUser.role === 'ADMIN') {
      next()
      return
    }

    if (targetUser.id !== authenticatedUser.id) {
      throw forbidden()
    }

    next()
  })
}
