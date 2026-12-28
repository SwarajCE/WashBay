import type { Request, Response } from 'express'

import { getPublicCenter, listPublicCenters } from '../services/public-center.service.js'
import { sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import {
  validateCenterId,
  validatePublicCenterQuery,
} from '../validators/public-center.validator.js'

export const listCenters = asyncHandler(async (request: Request, response: Response) => {
  const input = validatePublicCenterQuery(request.query)
  const page = await listPublicCenters(input)

  sendSuccess(response, page, request.correlationId)
})

export const getCenter = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const center = await getPublicCenter(centerId)

  sendSuccess(response, center, request.correlationId)
})
