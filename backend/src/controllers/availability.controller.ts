import type { Request, Response } from 'express'

import { getAvailability } from '../services/availability.service.js'
import { sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import { validateAvailabilityQuery } from '../validators/availability.validator.js'

export const getCenterAvailability = asyncHandler(async (request: Request, response: Response) => {
  const input = validateAvailabilityQuery(request.query)
  const availability = await getAvailability(input)

  sendSuccess(response, availability, request.correlationId)
})
