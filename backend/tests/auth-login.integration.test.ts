import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { env } from '../src/config/env.js'

const loginEmail = 'login.customer@washbay.test'
const loginPassword = 'Login!Test2026'

beforeAll(async () => {
  await prisma.user.deleteMany({
    where: { email: loginEmail },
  })

  await prisma.user.create({
    data: {
      email: loginEmail,
      passwordHash: await bcrypt.hash(loginPassword, 12),
      name: 'Login Test Customer',
      role: Role.CUSTOMER,
      isActive: true,
    },
  })
})

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: loginEmail },
  })
  await prisma.$disconnect()
})

describe('POST /api/v1/auth/login', () => {
  it('logs in with valid credentials and returns a signed access token', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
      email: loginEmail,
      password: loginPassword,
    })

    const parsedBody: unknown = JSON.parse(response.text)

    expect(response.status).toBe(200)
    expect(parsedBody).toMatchObject({
      success: true,
      data: {
        user: {
          email: loginEmail,
          role: Role.CUSTOMER,
        },
      },
    })

    if (
      typeof parsedBody !== 'object' ||
      parsedBody === null ||
      !('data' in parsedBody) ||
      typeof parsedBody.data !== 'object' ||
      parsedBody.data === null ||
      !('accessToken' in parsedBody.data) ||
      typeof parsedBody.data.accessToken !== 'string'
    ) {
      throw new Error('Login response did not contain an access token.')
    }

    const payload = jwt.verify(parsedBody.data.accessToken, env.JWT_SECRET)
    expect(payload).toMatchObject({
      role: Role.CUSTOMER,
    })
    expect(parsedBody).not.toHaveProperty('data.user.passwordHash')
  })

  it('returns 401 for an incorrect password', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
      email: loginEmail,
      password: 'Incorrect!Password2026',
    })

    expect(response.status).toBe(401)
    expect(JSON.parse(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
      },
    })
  })

  it('returns 401 for an unknown email', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
      email: 'unknown.login@washbay.test',
      password: loginPassword,
    })

    expect(response.status).toBe(401)
  })
})

describe('GET /api/v1/auth/me', () => {
  it('returns the authenticated user with a valid Bearer token', async () => {
    const loginResponse = await request(app).post('/api/v1/auth/login').send({
      email: loginEmail,
      password: loginPassword,
    })

    const loginBody: unknown = JSON.parse(loginResponse.text)
    if (
      typeof loginBody !== 'object' ||
      loginBody === null ||
      !('data' in loginBody) ||
      typeof loginBody.data !== 'object' ||
      loginBody.data === null ||
      !('accessToken' in loginBody.data) ||
      typeof loginBody.data.accessToken !== 'string'
    ) {
      throw new Error('Login response did not contain an access token.')
    }

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginBody.data.accessToken}`)

    expect(response.status).toBe(200)
    expect(JSON.parse(response.text)).toMatchObject({
      success: true,
      data: {
        email: loginEmail,
        role: Role.CUSTOMER,
      },
    })
  })

  it('returns 401 when Authorization header is missing', async () => {
    const response = await request(app).get('/api/v1/auth/me')

    expect(response.status).toBe(401)
    expect(JSON.parse(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'INVALID_OR_EXPIRED_TOKEN',
      },
    })
  })

  it('returns 401 for an invalid JWT', async () => {
    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')

    expect(response.status).toBe(401)
  })

  it('returns 401 for an expired JWT', async () => {
    const expiredToken = jwt.sign(
      {
        userId: 999_999,
        role: Role.CUSTOMER,
      },
      env.JWT_SECRET,
      { expiresIn: -1 },
    )

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)

    expect(response.status).toBe(401)
    expect(JSON.parse(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'INVALID_OR_EXPIRED_TOKEN',
      },
    })
  })
})
