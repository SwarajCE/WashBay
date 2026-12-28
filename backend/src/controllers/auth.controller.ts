import { Role } from '@prisma/client'
import type { Request, Response } from 'express'

import { getAuthenticatedUser, loginUser, registerUser } from '../services/auth.service.js'
import { sendCreated, sendSuccess } from '../utils/api-response.js'
import { asyncHandler } from '../utils/async-handler.js'
import { validateLogin, validateRegistration } from '../validators/auth.validator.js'

export const registerCustomer = asyncHandler(async (request: Request, response: Response) => {
  const input = validateRegistration(request.body)
  const user = await registerUser(input, Role.CUSTOMER)

  sendCreated(response, user, request.correlationId, 'Customer account created.')
})

export const registerCenterOwner = asyncHandler(async (request: Request, response: Response) => {
  const input = validateRegistration(request.body)
  const user = await registerUser(input, Role.CENTER_OWNER)

  sendCreated(response, user, request.correlationId, 'Center owner account created.')
})

export const login = asyncHandler(async (request: Request, response: Response) => {
  const input = validateLogin(request.body)
  const result = await loginUser(input)

  sendSuccess(response, result, request.correlationId, undefined, 'Login successful.')
})

export const getMe = asyncHandler(async (request: Request, response: Response) => {
  if (request.authenticatedUser === undefined) {
    throw new Error('Authenticated user was not attached to the request.')
  }

  const user = await getAuthenticatedUser(request.authenticatedUser.id)
  sendSuccess(response, user, request.correlationId)
})
