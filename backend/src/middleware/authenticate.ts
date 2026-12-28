import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

import { getAuthenticatedUser } from '../services/auth.service.js'
import { ApplicationError } from '../utils/application-error.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpStatus } from '../utils/http-status.js'
import { verifyAccessToken } from '../utils/jwt.js'

function authenticationError(message: string): ApplicationError {
  return new ApplicationError(HttpStatus.UNAUTHORIZED, 'INVALID_OR_EXPIRED_TOKEN', message)
}

export const authenticate = asyncHandler(
  async (request: Request, _response: Response, _next: NextFunction) => {
    void _response

    const authorizationHeader = request.get('authorization')

    const bearerMatch = /^Bearer\s+(.+)$/i.exec(authorizationHeader ?? '')

    if (bearerMatch === null) {
      throw authenticationError('A valid Bearer access token is required.')
    }

    const token = bearerMatch[1]?.trim()

    if (token === undefined || token.length === 0) {
      throw authenticationError('A valid Bearer access token is required.')
    }

    let payload
    try {
      payload = verifyAccessToken(token)
    } catch (error: unknown) {
      if (error instanceof jwt.TokenExpiredError) {
        throw authenticationError('The access token has expired.')
      }

      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
        throw authenticationError('The access token is invalid.')
      }

      throw error
    }

    const user = await getAuthenticatedUser(payload.userId)
    request.authenticatedUser = {
      id: user.id,
      email: user.email,
      role: user.role,
    }

    _next()
  },
)
