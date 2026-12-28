import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  getBookings,
  getCenters,
  getUsers,
  updateCenterStatus,
  updateUserStatus,
} from '../controllers/admin.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeRoles } from '../middleware/authorize.js'

export const adminRouter = Router()

adminRouter.use(authenticate, authorizeRoles(Role.ADMIN))
adminRouter.get('/users', getUsers)
adminRouter.patch('/users/:userId/status', updateUserStatus)
adminRouter.get('/centers', getCenters)
adminRouter.patch('/centers/:centerId/status', updateCenterStatus)
adminRouter.get('/bookings', getBookings)
