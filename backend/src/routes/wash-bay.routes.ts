import { Role } from '@prisma/client'
import { Router } from 'express'

import {
  addWashBay,
  listWashBays,
  removeWashBay,
  updateWashBayStatus,
} from '../controllers/wash-bay.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { authorizeCenterOwnership, authorizeRoles } from '../middleware/authorize.js'

export const washBayRouter = Router({ mergeParams: true })

washBayRouter.use(authenticate, authorizeRoles(Role.CENTER_OWNER), authorizeCenterOwnership())

washBayRouter.get('/', listWashBays)
washBayRouter.post('/', addWashBay)
washBayRouter.patch('/:bayId/status', updateWashBayStatus)
washBayRouter.delete('/:bayId', removeWashBay)
