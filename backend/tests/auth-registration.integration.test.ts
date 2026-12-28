import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'

const testEmails = [
  'registration.customer@washbay.test',
  'registration.owner@washbay.test',
  'registration.duplicate@washbay.test',
] as const

const strongPassword = 'WashBay!2026'

beforeAll(async () => {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [...testEmails],
      },
    },
  })
})

afterAll(async () => {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [...testEmails],
      },
    },
  })
  await prisma.$disconnect()
})

describe('POST /api/v1/auth/register', () => {
  it('registers a customer with a bcrypt password and safe response', async () => {
    const response = await request(app).post('/api/v1/auth/register/customer').send({
      name: 'Customer Example',
      email: testEmails[0],
      password: strongPassword,
    })

    const parsedBody: unknown = JSON.parse(response.text)

    expect(response.status).toBe(201)
    expect(parsedBody).toMatchObject({
      success: true,
      data: {
        email: testEmails[0],
        name: 'Customer Example',
        role: Role.CUSTOMER,
        isActive: true,
      },
    })
    expect(parsedBody).not.toHaveProperty('data.password')
    expect(parsedBody).not.toHaveProperty('data.passwordHash')

    const storedUser = await prisma.user.findUniqueOrThrow({
      where: { email: testEmails[0] },
    })
    expect(await bcrypt.compare(strongPassword, storedUser.passwordHash)).toBe(true)
  })

  it('registers a center owner with the CENTER_OWNER role', async () => {
    const response = await request(app).post('/api/v1/auth/register/center-owner').send({
      name: 'Owner Example',
      email: testEmails[1],
      password: strongPassword,
    })

    const parsedBody: unknown = JSON.parse(response.text)

    expect(response.status).toBe(201)
    expect(parsedBody).toMatchObject({
      success: true,
      data: {
        email: testEmails[1],
        name: 'Owner Example',
        role: Role.CENTER_OWNER,
        isActive: true,
      },
    })
    expect(parsedBody).not.toHaveProperty('data.passwordHash')
  })

  it('returns 409 for duplicate email registration', async () => {
    const registration = {
      name: 'Duplicate Example',
      email: testEmails[2],
      password: strongPassword,
    }

    const firstResponse = await request(app)
      .post('/api/v1/auth/register/customer')
      .send(registration)
    expect(firstResponse.status).toBe(201)

    const duplicateResponse = await request(app)
      .post('/api/v1/auth/register/customer')
      .send(registration)

    const duplicateBody: unknown = JSON.parse(duplicateResponse.text)

    expect(duplicateResponse.status).toBe(409)
    expect(duplicateBody).toMatchObject({
      success: false,
      error: {
        code: 'EMAIL_ALREADY_EXISTS',
      },
    })
  })

  it.each([
    {
      label: 'invalid email',
      body: {
        name: 'Invalid Email',
        email: 'not-an-email',
        password: strongPassword,
      },
    },
    {
      label: 'weak password',
      body: {
        name: 'Weak Password',
        email: 'registration.weak@washbay.test',
        password: 'password',
      },
    },
    {
      label: 'missing name',
      body: {
        email: 'registration.name@washbay.test',
        password: strongPassword,
      },
    },
    {
      label: 'self-assigned admin role',
      body: {
        name: 'Admin Injection',
        email: 'registration.admin@washbay.test',
        password: strongPassword,
        role: Role.ADMIN,
      },
    },
  ])('returns 422 for $label', async ({ body }) => {
    const response = await request(app).post('/api/v1/auth/register/customer').send(body)

    const parsedBody: unknown = JSON.parse(response.text)

    expect(response.status).toBe(422)
    expect(parsedBody).toMatchObject({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
      },
    })
  })
})
