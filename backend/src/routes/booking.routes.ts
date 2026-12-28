import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  cancelBooking,
  createCustomerBooking,
  getBooking,
  listBookings,
} from '../controllers/booking.controller.js'
import { createReview } from '../controllers/review.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeBookingOwnership, authorizeRoles } from '../middleware/authorize.js'

export const bookingRouter = Router()

bookingRouter.post('/', authenticate, authorizeRoles(Role.CUSTOMER), createCustomerBooking)
bookingRouter.get('/', authenticate, authorizeRoles(Role.CUSTOMER), listBookings)
bookingRouter.get(
  '/:id',
  authenticate,
  authorizeRoles(Role.CUSTOMER),
  authorizeBookingOwnership('id'),
  getBooking,
)
bookingRouter.patch(
  '/:id/cancel',
  authenticate,
  authorizeRoles(Role.CUSTOMER),
  authorizeBookingOwnership('id'),
  cancelBooking,
)
bookingRouter.post(
  '/:id/review',
  authenticate,
  authorizeRoles(Role.CUSTOMER),
  authorizeBookingOwnership('id'),
  createReview,
)
