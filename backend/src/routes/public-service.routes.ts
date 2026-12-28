import { Router } from 'express'

import { listServices } from '../controllers/service.controller.js'

export const publicServiceRouter = Router({ mergeParams: true })

publicServiceRouter.get('/', listServices)
