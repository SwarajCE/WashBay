import type { Request, Response } from 'express'

import { createBookingReview, listPublicCenterReviews } from '../services/review.service.js'
import { sendCreated, sendSuccess } from '../utils/api-response.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'
import { validateBookingId } from '../validators/booking.validator.js'
import { validateCenterId } from '../validators/public-center.validator.js'
import { validatePublicReviewQuery, validateReviewCreate } from '../validators/review.validator.js'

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

export const createReview = asyncHandler(async (request: Request, response: Response) => {
  const bookingId = validateBookingId(request.params['id'])
  const input = validateReviewCreate(request.body)
  const review = await createBookingReview(authenticatedCustomerId(request), bookingId, input)

  sendCreated(response, review, request.correlationId, 'Review created.')
})

export const listReviews = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validatePublicReviewQuery(request.query)
  const reviews = await listPublicCenterReviews(centerId, input)

  sendSuccess(response, reviews, request.correlationId)
})
