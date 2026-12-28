import type { Request, Response } from 'express'

import {
  configureOperatingHours,
  createCenter,
  getOwnCenter,
  getOwnCenters,
  setBayCount,
  updateCenter,
  updateCenterStatus,
} from '../services/center.service.js'
import { sendCreated, sendSuccess } from '../utils/api-response.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'
import {
  validateBayCount,
  validateCenterCreate,
  validateCenterId,
  validateCenterStatus,
  validateCenterUpdate,
  validateOperatingHours,
} from '../validators/center.validator.js'

function authenticatedOwnerId(request: Request): number {
  if (request.authenticatedUser === undefined) {
    throw new ApplicationError(
      HttpStatus.UNAUTHORIZED,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required.',
    )
  }

  return request.authenticatedUser.id
}

export const createWashingCenter = asyncHandler(async (request: Request, response: Response) => {
  const input = validateCenterCreate(request.body)
  const center = await createCenter(authenticatedOwnerId(request), input)

  sendCreated(response, center, request.correlationId, 'Washing center registered.')
})

export const listOwnCenters = asyncHandler(async (request: Request, response: Response) => {
  const centers = await getOwnCenters(authenticatedOwnerId(request))
  sendSuccess(response, centers, request.correlationId)
})

export const getWashingCenter = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const center = await getOwnCenter(authenticatedOwnerId(request), centerId)

  sendSuccess(response, center, request.correlationId)
})

export const updateWashingCenter = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validateCenterUpdate(request.body)
  const center = await updateCenter(authenticatedOwnerId(request), centerId, input)

  sendSuccess(response, center, request.correlationId, undefined, 'Washing center updated.')
})

export const updateOperatingHours = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validateOperatingHours(request.body)
  const center = await configureOperatingHours(authenticatedOwnerId(request), centerId, input)

  sendSuccess(response, center, request.correlationId, undefined, 'Operating hours updated.')
})

export const updateBayCount = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validateBayCount(request.body)
  const center = await setBayCount(authenticatedOwnerId(request), centerId, input)

  sendSuccess(response, center, request.correlationId, undefined, 'Wash bay count updated.')
})

export const updateStatus = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateCenterId(request.params['centerId'])
  const input = validateCenterStatus(request.body)
  const center = await updateCenterStatus(authenticatedOwnerId(request), centerId, input)

  sendSuccess(response, center, request.correlationId, undefined, 'Washing center status updated.')
})
