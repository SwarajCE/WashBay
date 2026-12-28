import type { SignOptions } from 'jsonwebtoken'
import jwt from 'jsonwebtoken'

import { env } from '../config/env.js'

export interface AccessTokenPayload {
  userId: number
  role: 'CUSTOMER' | 'CENTER_OWNER' | 'ADMIN'
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const expiresIn = env.JWT_EXPIRES_IN as SignOptions['expiresIn']
  const options: SignOptions =
    expiresIn === undefined ? { algorithm: 'HS256' } : { algorithm: 'HS256', expiresIn }

  return jwt.sign(payload, env.JWT_SECRET, options)
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  })

  if (
    typeof decoded === 'string' ||
    typeof decoded['userId'] !== 'number' ||
    typeof decoded['role'] !== 'string' ||
    !['CUSTOMER', 'CENTER_OWNER', 'ADMIN'].includes(decoded['role'])
  ) {
    throw new jwt.JsonWebTokenError('Invalid access token payload.')
  }

  return {
    userId: decoded['userId'],
    role: decoded['role'] as AccessTokenPayload['role'],
  }
}
