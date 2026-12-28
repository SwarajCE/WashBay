import type { Request, Response } from 'express'

import {
  cancelCustomerBooking,
  createBooking,
  getCustomerBookingDetails,
  listCustomerBookings,
} from '../services/booking.service.js'
import { sendCreated, sendSuccess } from '../utils/api-response.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'
import {
  validateBookingCreate,
  validateBookingId,
  validateBookingListQuery,
  validateCancelBooking,
} from '../validators/booking.validator.js'

function authenticatedCustomerId(request: Request): number {
  if (request.authenticatedUser === undefined) {
    throw new ApplicationError(
      HttpStatus.UNAUTHORIZED,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required.',
    )
  }
  return request.authenticatedUser.id
}

export const createCustomerBooking = asyncHandler(async (request: Request, response: Response) => {
  const input = validateBookingCreate(request.body)
  const booking = await createBooking(authenticatedCustomerId(request), input)

  sendCreated(response, booking, request.correlationId, 'Booking created.')
})

export const listBookings = asyncHandler(async (request: Request, response: Response) => {
  const input = validateBookingListQuery(request.query)
  const page = await listCustomerBookings(authenticatedCustomerId(request), input)

  sendSuccess(response, page, request.correlationId)
})

export const getBooking = asyncHandler(async (request: Request, response: Response) => {
  const bookingId = validateBookingId(request.params['id'])
  const booking = await getCustomerBookingDetails(authenticatedCustomerId(request), bookingId)

  sendSuccess(response, booking, request.correlationId)
})

export const cancelBooking = asyncHandler(async (request: Request, response: Response) => {
  const bookingId = validateBookingId(request.params['id'])
  const input = validateCancelBooking(request.body)
  const booking = await cancelCustomerBooking(authenticatedCustomerId(request), bookingId, input)

  sendSuccess(response, booking, request.correlationId, undefined, 'Booking cancelled.')
})
