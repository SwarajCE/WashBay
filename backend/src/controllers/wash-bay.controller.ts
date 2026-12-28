import type { Request, Response } from 'express'

import {
  createCenterBay,
  deleteCenterBay,
  listCenterBays,
  updateCenterBayStatus,
} from '../services/wash-bay.service.js'
import { sendCreated, sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import {
  validateBayCreate,
  validateBayId,
  validateBayStatus,
  validateCenterId,
} from '../validators/wash-bay.validator.js'

export const listWashBays = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const bays = await listCenterBays(centerId)

  sendSuccess(response, bays, request.correlationId)
})

export const addWashBay = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validateBayCreate(request.body)
  const bay = await createCenterBay(centerId, input)

  sendCreated(response, bay, request.correlationId, 'Wash bay added.')
})

export const updateWashBayStatus = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const bayId = validateBayId(request.params['bayId'])
  const input = validateBayStatus(request.body)
  const bay = await updateCenterBayStatus(centerId, bayId, input)

  sendSuccess(response, bay, request.correlationId, undefined, 'Wash bay status updated.')
})

export const removeWashBay = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const bayId = validateBayId(request.params['bayId'])
  await deleteCenterBay(centerId, bayId)

  sendSuccess(response, { deleted: true }, request.correlationId, undefined, 'Wash bay deleted.')
})
