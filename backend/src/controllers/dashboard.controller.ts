import type { Request, Response } from 'express'

import { getAdminDashboard } from '../services/admin-dashboard.service.js'
import { getOwnerDashboard } from '../services/owner-dashboard.service.js'
import { sendSuccess } from '../utils/api-response.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'
import {
  validateAdminDashboardQuery,
  validateOwnerDashboardQuery,
} from '../validators/dashboard.validator.js'

function authenticatedUserId(request: Request): number {
  if (request.authenticatedUser === undefined) {
    throw new ApplicationError(
      HttpStatus.UNAUTHORIZED,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required.',
    )
  }
  return request.authenticatedUser.id
}

export const getOwnerDashboardData = asyncHandler(async (request: Request, response: Response) => {
  const input = validateOwnerDashboardQuery(request.query)
  const dashboard = await getOwnerDashboard(authenticatedUserId(request), input)

  sendSuccess(response, dashboard, request.correlationId)
})

export const getAdminDashboardData = asyncHandler(async (request: Request, response: Response) => {
  const input = validateAdminDashboardQuery(request.query)
  const dashboard = await getAdminDashboard(input)

  sendSuccess(response, dashboard, request.correlationId)
})
