import type { Request, Response } from 'express'

import {
  listAdminBookings,
  listAdminCenters,
  listAdminUsers,
  updateAdminCenterStatus,
  updateAdminUserStatus,
} from '../services/admin.service.js'
import { sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import {
  validateAdminBookingQuery,
  validateAdminCenterQuery,
  validateAdminCenterStatus,
  validateAdminUserQuery,
  validateId,
  validateUserStatus,
} from '../validators/admin.validator.js'

export const getUsers = asyncHandler(async (request: Request, response: Response) => {
  const input = validateAdminUserQuery(request.query)
  const page = await listAdminUsers(input)

  sendSuccess(response, page, request.correlationId)
})

export const updateUserStatus = asyncHandler(async (request: Request, response: Response) => {
  const userId = validateId(request.params['userId'])
  const input = validateUserStatus(request.body)
  const user = await updateAdminUserStatus(userId, input)

  sendSuccess(response, user, request.correlationId, undefined, 'User status updated.')
})

export const getCenters = asyncHandler(async (request: Request, response: Response) => {
  const input = validateAdminCenterQuery(request.query)
  const page = await listAdminCenters(input)

  sendSuccess(response, page, request.correlationId)
})

export const updateCenterStatus = asyncHandler(async (request: Request, response: Response) => {
  const centerId = validateId(request.params['centerId'])
  const input = validateAdminCenterStatus(request.body)
  const center = await updateAdminCenterStatus(centerId, input)

  sendSuccess(response, center, request.correlationId, undefined, 'Center status updated.')
})

export const getBookings = asyncHandler(async (request: Request, response: Response) => {
  const input = validateAdminBookingQuery(request.query)
  const page = await listAdminBookings(input)

  sendSuccess(response, page, request.correlationId)
})
