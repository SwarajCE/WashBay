import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  getBookingForOwner,
  listBookingsForOwner,
  updateBookingStatusForOwner,
} from '../controllers/owner-booking.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeBookingOwnership, authorizeRoles } from '../middleware/authorize.js'

export const ownerBookingRouter = Router()

ownerBookingRouter.get('/', authenticate, authorizeRoles(Role.CENTER_OWNER), listBookingsForOwner)
ownerBookingRouter.get(
  '/:id',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeBookingOwnership('id'),
  getBookingForOwner,
)
ownerBookingRouter.patch(
  '/:id/status',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeBookingOwnership('id'),
  updateBookingStatusForOwner,
)
