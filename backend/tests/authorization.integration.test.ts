import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import express, { Router } from 'express'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { prisma } from '../src/config/database.js'
import { authenticate } from '../src/middleware/authenticate.js'
import {
  authorizeBookingOwnership,
  authorizeCenterOwnership,
  authorizeRoles,
  authorizeUserOwnership,
} from '../src/middleware/authorize.js'
import { correlationId } from '../src/middleware/correlation-id.js'
import { errorHandler } from '../src/middleware/error-handler.js'
import { notFound } from '../src/middleware/not-found.js'
import { sendSuccess } from '../src/utils/api-response.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'authorization.customer.one@washbay.test',
  'authorization.customer.two@washbay.test',
  'authorization.owner.one@washbay.test',
  'authorization.owner.two@washbay.test',
  'authorization.admin@washbay.test',
] as const

const testCenterNames = ['Authorization Center One', 'Authorization Center Two'] as const
const testRegistrationNumber = 'AUTH-TEST-1001'

let customerOneId = 0
let customerTwoId = 0
let ownerOneId = 0
let ownerTwoId = 0
let adminId = 0
let centerOneId = 0
let centerTwoId = 0
let bookingOneId = 0

function createAuthorizationTestApp() {
  const testApp = express()
  const testRouter = Router()

  testRouter.get('/customer', authenticate, authorizeRoles(Role.CUSTOMER), (_request, response) => {
    sendSuccess(response, { allowed: true }, 'test-correlation-id')
  })
  testRouter.get(
    '/center-owner',
    authenticate,
    authorizeRoles(Role.CENTER_OWNER),
    (_request, response) => {
      sendSuccess(response, { allowed: true }, 'test-correlation-id')
    },
  )
  testRouter.get('/admin', authenticate, authorizeRoles(Role.ADMIN), (_request, response) => {
    sendSuccess(response, { allowed: true }, 'test-correlation-id')
  })
  testRouter.get(
    '/center/:centerId',
    authenticate,
    authorizeCenterOwnership(),
    (_request, response) => {
      sendSuccess(response, { allowed: true }, 'test-correlation-id')
    },
  )
  testRouter.get(
    '/booking/:bookingId',
    authenticate,
    authorizeBookingOwnership(),
    (_request, response) => {
      sendSuccess(response, { allowed: true }, 'test-correlation-id')
    },
  )
  testRouter.get('/user/:userId', authenticate, authorizeUserOwnership(), (_request, response) => {
    sendSuccess(response, { allowed: true }, 'test-correlation-id')
  })

  testApp.use(correlationId)
  testApp.use(express.json())
  testApp.use('/test', testRouter)
  testApp.use(notFound)
  testApp.use(errorHandler)

  return testApp
}

const testApp = createAuthorizationTestApp()

function tokenFor(userId: number, role: Role): string {
  return signAccessToken({ userId, role })
}

beforeAll(async () => {
  await prisma.booking.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...testCenterNames],
        },
      },
    },
  })
  await prisma.servicePricing.deleteMany({
    where: {
      service: {
        washingCenter: {
          name: {
            in: [...testCenterNames],
          },
        },
      },
    },
  })
  await prisma.service.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...testCenterNames],
        },
      },
    },
  })
  await prisma.washBay.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...testCenterNames],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: { name: { in: [...testCenterNames] } },
  })
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [...testEmails],
      },
    },
  })

  const passwordHash = await bcrypt.hash('Authorization!2026', 12)
  const customerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Customer One',
      role: Role.CUSTOMER,
    },
  })

  const customerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Customer Two',
      role: Role.CUSTOMER,
    },
  })
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[3],
      passwordHash,
      name: 'Owner Two',
      role: Role.CENTER_OWNER,
    },
  })
  const admin = await prisma.user.create({
    data: {
      email: testEmails[4],
      passwordHash,
      name: 'Admin',
      role: Role.ADMIN,
    },
  })

  customerOneId = customerOne.id
  customerTwoId = customerTwo.id
  ownerOneId = ownerOne.id
  ownerTwoId = ownerTwo.id
  adminId = admin.id

  const centerOne = await prisma.washingCenter.create({
    data: {
      ownerId: ownerOneId,
      name: testCenterNames[0],
      email: 'authorization.center.one@washbay.test',
      address: '1 Test Street',
      city: 'Test City',
      state: 'Test State',
      postalCode: '000001',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })
  const centerTwo = await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: testCenterNames[1],
      email: 'authorization.center.two@washbay.test',
      address: '2 Test Street',
      city: 'Test City',
      state: 'Test State',
      postalCode: '000002',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })

  centerOneId = centerOne.id
  centerTwoId = centerTwo.id

  const bay = await prisma.washBay.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Authorization Bay',
      status: 'ACTIVE',
    },
  })
  const service = await prisma.service.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Authorization Service',
      status: 'ACTIVE',
    },
  })
  const pricing = await prisma.servicePricing.create({
    data: {
      serviceId: service.id,
      vehicleCategory: 'FOUR_WHEELER',
      price: '500.00',
      durationMinutes: 30,
    },
  })
  const startTime = new Date('2030-01-01T10:00:00.000Z')
  const booking = await prisma.booking.create({
    data: {
      customerId: customerOneId,
      washingCenterId: centerOneId,
      washBayId: bay.id,
      serviceId: service.id,
      servicePricingId: pricing.id,
      bookingDate: new Date('2030-01-01T00:00:00.000Z'),
      startTime,
      endTime: new Date(startTime.getTime() + 30 * 60 * 1000),
      vehicleCategory: 'FOUR_WHEELER',
      vehicleRegistrationNumber: testRegistrationNumber,
      serviceName: service.name,
      price: '500.00',
      durationMinutes: 30,
      status: 'CONFIRMED',
    },
  })
  bookingOneId = booking.id
})

afterAll(async () => {
  await prisma.booking.deleteMany({
    where: { vehicleRegistrationNumber: testRegistrationNumber },
  })
  await prisma.servicePricing.deleteMany({
    where: {
      service: {
        washingCenterId: {
          in: [centerOneId, centerTwoId],
        },
      },
    },
  })
  await prisma.service.deleteMany({
    where: { washingCenterId: { in: [centerOneId, centerTwoId] } },
  })
  await prisma.washBay.deleteMany({
    where: { washingCenterId: { in: [centerOneId, centerTwoId] } },
  })
  await prisma.washingCenter.deleteMany({
    where: { id: { in: [centerOneId, centerTwoId] } },
  })
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [...testEmails],
      },
    },
  })
  await prisma.$disconnect()
})

describe('role authorization', () => {
  it('allows CUSTOMER to access customer routes', async () => {
    const response = await request(testApp)
      .get('/test/customer')
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects CENTER_OWNER from a CUSTOMER route', async () => {
    const response = await request(testApp)
      .get('/test/customer')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(403)
  })

  it('allows CENTER_OWNER to access owner routes', async () => {
    const response = await request(testApp)
      .get('/test/center-owner')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
  })

  it('allows ADMIN to access admin routes', async () => {
    const response = await request(testApp)
      .get('/test/admin')
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)

    expect(response.status).toBe(200)
  })

  it('rejects unauthenticated requests', async () => {
    const response = await request(testApp).get('/test/customer')

    expect(response.status).toBe(401)
  })
})

describe('center ownership authorization', () => {
  it('allows a center owner to access their own center', async () => {
    const response = await request(testApp)
      .get(`/test/center/${centerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects a center owner from another owner center', async () => {
    const response = await request(testApp)
      .get(`/test/center/${centerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(403)
  })

  it('allows ADMIN to access any center', async () => {
    const response = await request(testApp)
      .get(`/test/center/${centerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)

    expect(response.status).toBe(200)
  })
})

describe('booking ownership authorization', () => {
  it('allows a customer to access their own booking', async () => {
    const response = await request(testApp)
      .get(`/test/booking/${bookingOneId}`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects a customer from another customer booking', async () => {
    const response = await request(testApp)
      .get(`/test/booking/${bookingOneId}`)
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)

    expect(response.status).toBe(403)
  })

  it('allows a center owner to access their center booking', async () => {
    const response = await request(testApp)
      .get(`/test/booking/${bookingOneId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects a center owner from another center booking', async () => {
    const response = await request(testApp)
      .get(`/test/booking/${bookingOneId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(403)
  })

  it('allows ADMIN to access platform-wide bookings', async () => {
    const response = await request(testApp)
      .get(`/test/booking/${bookingOneId}`)
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)

    expect(response.status).toBe(200)
  })
})

describe('user ownership authorization', () => {
  it('allows a user to access their own account', async () => {
    const response = await request(testApp)
      .get(`/test/user/${customerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects a user from another account', async () => {
    const response = await request(testApp)
      .get(`/test/user/${customerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)

    expect(response.status).toBe(403)
  })

  it('allows ADMIN to access any user', async () => {
    const response = await request(testApp)
      .get(`/test/user/${customerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)

    expect(response.status).toBe(200)
  })
})
