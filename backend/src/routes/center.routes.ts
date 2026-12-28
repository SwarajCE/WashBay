import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  createWashingCenter,
  getWashingCenter,
  listOwnCenters,
  updateBayCount,
  updateOperatingHours,
  updateStatus,
  updateWashingCenter,
} from '../controllers/center.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeCenterOwnership, authorizeRoles } from '../middleware/authorize.js'
import { serviceRouter } from './service.routes.js'
import { washBayRouter } from './wash-bay.routes.js'

export const centerRouter = Router()

centerRouter.post('/', authenticate, authorizeRoles(Role.CENTER_OWNER), createWashingCenter)
centerRouter.use('/:centerId/bays', washBayRouter)
centerRouter.use('/:centerId/services', serviceRouter)
centerRouter.get('/', authenticate, authorizeRoles(Role.CENTER_OWNER), listOwnCenters)
centerRouter.get(
  '/:centerId',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  getWashingCenter,
)
centerRouter.patch(
  '/:centerId',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateWashingCenter,
)
centerRouter.put(
  '/:centerId/operating-hours',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateOperatingHours,
)
centerRouter.put(
  '/:centerId/bays/count',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateBayCount,
)
centerRouter.patch(
  '/:centerId/status',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateStatus,
)
