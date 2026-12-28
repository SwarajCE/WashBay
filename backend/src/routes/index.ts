import { Router } from 'express'

import { adminRouter } from './admin.routes.js'
import { authRouter } from './auth.routes.js'
import { availabilityRouter } from './availability.routes.js'
import { bookingRouter } from './booking.routes.js'
import { centerRouter } from './center.routes.js'
import { adminDashboardRouter, ownerDashboardRouter } from './dashboard.routes.js'
import { healthRouter } from './health.routes.js'
import { ownerBookingRouter } from './owner-booking.routes.js'
import { publicCenterRouter } from './public-center.routes.js'
import { publicServiceRouter } from './public-service.routes.js'

export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/availability', availabilityRouter)
apiRouter.use('/bookings', bookingRouter)
apiRouter.use('/owner/bookings', ownerBookingRouter)
apiRouter.use('/owner/dashboard', ownerDashboardRouter)
apiRouter.use('/admin/dashboard', adminDashboardRouter)
apiRouter.use('/admin', adminRouter)
apiRouter.use('/centers', centerRouter)
apiRouter.use('/public/centers/:centerId/services', publicServiceRouter)
apiRouter.use('/public/centers', publicCenterRouter)
