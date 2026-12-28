import type { Request, Response } from 'express'

import {
  getOwnerBookingDetails,
  listOwnerBookings,
  updateOwnerBookingStatus,
} from '../services/booking.service.js'
import { sendSuccess } from '../utils/api-response.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'
import {
  validateBookingId,
  validateOwnerBookingListQuery,
  validateOwnerStatus,
} from '../validators/booking.validator.js'

function authenticatedOwnerId(request: Request): number {
  if (request.authenticatedUser === undefined) {
    throw new ApplicationError(
      HttpStatus.UNAUTHORIZED,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required.',
    )
  }
  return request.authenticatedUser.id
}

export const listBookingsForOwner = asyncHandler(async (request: Request, response: Response) => {
  const input = validateOwnerBookingListQuery(request.query)
  const page = await listOwnerBookings(authenticatedOwnerId(request), input)

  sendSuccess(response, page, request.correlationId)
})

export const getBookingForOwner = asyncHandler(async (request: Request, response: Response) => {
  const bookingId = validateBookingId(request.params['id'])
  const booking = await getOwnerBookingDetails(authenticatedOwnerId(request), bookingId)

  sendSuccess(response, booking, request.correlationId)
})

export const updateBookingStatusForOwner = asyncHandler(
  async (request: Request, response: Response) => {
    const bookingId = validateBookingId(request.params['id'])
    const input = validateOwnerStatus(request.body)
    const booking = await updateOwnerBookingStatus(authenticatedOwnerId(request), bookingId, input)

    sendSuccess(response, booking, request.correlationId, undefined, 'Booking status updated.')
  },
)
