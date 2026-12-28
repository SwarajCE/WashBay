import type { Request, Response } from 'express'

import { getHealthStatus } from '../services/health.service.js'
import { sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import { validateHealthRequest } from '../validators/health.validator.js'

export const getHealth = asyncHandler(async (request: Request, response: Response) => {
  validateHealthRequest(request)
  const health = await getHealthStatus()

  sendSuccess(response, health, request.correlationId)
})
