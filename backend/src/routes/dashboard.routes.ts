import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  getAdminDashboardData,
  getOwnerDashboardData,
} from '../controllers/dashboard.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeRoles } from '../middleware/authorize.js'

export const ownerDashboardRouter = Router()
export const adminDashboardRouter = Router()

ownerDashboardRouter.get(
  '/',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  getOwnerDashboardData,
)

adminDashboardRouter.get('/', authenticate, authorizeRoles(Role.ADMIN), getAdminDashboardData)
