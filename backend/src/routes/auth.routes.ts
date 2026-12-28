import { Router } from 'express'

import {
  getMe,
  login,
  registerCenterOwner,
  registerCustomer,
} from '../controllers/auth.controller.js'
import { authRateLimiter } from '../middleware/auth-rate-limit.js'
import { authenticate } from '../middleware/authenticate.js'

export const authRouter = Router()

authRouter.post('/register/customer', authRateLimiter, registerCustomer)
authRouter.post('/register/center-owner', authRateLimiter, registerCenterOwner)
authRouter.post('/login', authRateLimiter, login)
authRouter.get('/me', authenticate, getMe)
