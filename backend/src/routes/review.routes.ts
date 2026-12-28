import { Router } from 'express'

import { listReviews } from '../controllers/review.controller.js'

export const publicReviewRouter = Router({ mergeParams: true })

publicReviewRouter.get('/', listReviews)
