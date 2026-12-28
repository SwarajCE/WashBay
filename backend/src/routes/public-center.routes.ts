import { Router } from 'express'

import { getCenter, listCenters } from '../controllers/public-center.controller.js'
import { publicReviewRouter } from './review.routes.js'

export const publicCenterRouter = Router()

publicCenterRouter.get('/', listCenters)
publicCenterRouter.use('/:centerId/reviews', publicReviewRouter)
publicCenterRouter.get('/:centerId', getCenter)
