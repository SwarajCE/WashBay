import { Router } from 'express'

import { getCenterAvailability } from '../controllers/availability.controller.js'

export const availabilityRouter = Router()

availabilityRouter.get('/', getCenterAvailability)
