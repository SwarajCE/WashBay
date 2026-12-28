import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  addService,
  listOwnerServices,
  updateServiceDescription,
  updateServicePricing,
  updateServiceStatus,
} from '../controllers/service.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeCenterOwnership, authorizeRoles } from '../middleware/authorize.js'

export const serviceRouter = Router({ mergeParams: true })

serviceRouter.get(
  '/',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  listOwnerServices,
)
serviceRouter.post(
  '/',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  addService,
)
serviceRouter.patch(
  '/:serviceId',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateServiceDescription,
)
serviceRouter.patch(
  '/:serviceId/status',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateServiceStatus,
)
serviceRouter.put(
  '/:serviceId/pricing',
  authenticate,
  authorizeRoles(Role.CENTER_OWNER),
  authorizeCenterOwnership(),
  updateServicePricing,
)
