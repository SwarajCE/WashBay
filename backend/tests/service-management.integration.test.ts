import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { assertServiceActive } from '../src/services/service.service.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'service.owner.one@washbay.test',
  'service.owner.two@washbay.test',
  'service.customer@washbay.test',
] as const

const centerName = 'Service Management Test Center'
const otherCenterName = 'Other Service Management Test Center'

let ownerOneId = 0
let ownerTwoId = 0
let customerId = 0
let centerId = 0
let otherCenterId = 0
let serviceId = 0

function tokenFor(userId: number, role: Role): string {
  return signAccessToken({ userId, role })
}

function parseBody(responseText: string): unknown {
  return JSON.parse(responseText)
}

function getDataId(body: unknown): number {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('data' in body) ||
    typeof body.data !== 'object' ||
    body.data === null ||
    !('id' in body.data) ||
    typeof body.data.id !== 'number'
  ) {
    throw new Error('Response did not contain a numeric data.id.')
  }

  return body.data.id
}

beforeAll(async () => {
  await prisma.servicePricing.deleteMany({
    where: {
      service: {
        washingCenter: {
          name: {
            in: [centerName, otherCenterName],
          },
        },
      },
    },
  })
  await prisma.service.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [centerName, otherCenterName],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: {
      name: {
        in: [centerName, otherCenterName],
      },
    },
  })
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [...testEmails],
      },
    },
  })

  const passwordHash = await bcrypt.hash('ServiceTest!2026', 12)
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Service Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Service Owner Two',
      role: Role.CENTER_OWNER,
    },
  })
  const customer = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Service Customer',
      role: Role.CUSTOMER,
    },
  })

  ownerOneId = ownerOne.id
  ownerTwoId = ownerTwo.id
  customerId = customer.id

  const center = await prisma.washingCenter.create({
    data: {
      ownerId: ownerOneId,
      name: centerName,
      email: 'service.center@washbay.test',
      address: '1 Service Test Road',
      city: 'Test City',
      state: 'Test State',
      postalCode: '100001',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })
  const otherCenter = await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: otherCenterName,
      email: 'other.service.center@washbay.test',
      address: '2 Service Test Road',
      city: 'Test City',
      state: 'Test State',
      postalCode: '100002',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })

  centerId = center.id
  otherCenterId = otherCenter.id
})

afterAll(async () => {
  await prisma.servicePricing.deleteMany({
    where: {
      service: {
        washingCenter: {
          name: {
            in: [centerName, otherCenterName],
          },
        },
      },
    },
  })
  await prisma.service.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [centerName, otherCenterName],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: {
      name: {
        in: [centerName, otherCenterName],
      },
    },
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

describe('service management', () => {
  it('creates a service', async () => {
    const response = await request(app)
      .post(`/api/v1/centers/${centerId}/services`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        name: 'Basic Wash',
        description: 'Fictional basic wash service.',
      })

    const body = parseBody(response.text)

    expect(response.status).toBe(201)
    expect(body).toMatchObject({
      success: true,
      data: {
        washingCenterId: centerId,
        name: 'Basic Wash',
        description: 'Fictional basic wash service.',
        status: 'ACTIVE',
        pricings: [],
      },
    })
    serviceId = getDataId(body)
  })

  it('rejects customer and other-owner access', async () => {
    const customerResponse = await request(app)
      .get(`/api/v1/centers/${centerId}/services`)
      .set('Authorization', `Bearer ${tokenFor(customerId, Role.CUSTOMER)}`)

    const ownerResponse = await request(app)
      .get(`/api/v1/centers/${centerId}/services`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(customerResponse.status).toBe(403)
    expect(ownerResponse.status).toBe(403)
  })

  it('configures 2W, 3W and 4W pricing and durations', async () => {
    const response = await request(app)
      .put(`/api/v1/centers/${centerId}/services/${serviceId}/pricing`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send([
        {
          vehicleCategory: 'TWO_WHEELER',
          price: 100,
          durationMinutes: 20,
        },
        {
          vehicleCategory: 'THREE_WHEELER',
          price: 150,
          durationMinutes: 30,
        },
        {
          vehicleCategory: 'FOUR_WHEELER',
          price: 250,
          durationMinutes: 40,
        },
      ])

    expect(response.status).toBe(200)
    const body = parseBody(response.text)

    expect(body).toMatchObject({ success: true })
    expect(body).toHaveProperty('data.pricings.0.vehicleCategory', 'TWO_WHEELER')
    expect(body).toHaveProperty('data.pricings.0.price', '100.00')
    expect(body).toHaveProperty('data.pricings.0.durationMinutes', 20)
    expect(body).toHaveProperty('data.pricings.1.vehicleCategory', 'THREE_WHEELER')
    expect(body).toHaveProperty('data.pricings.1.price', '150.00')
    expect(body).toHaveProperty('data.pricings.1.durationMinutes', 30)
    expect(body).toHaveProperty('data.pricings.2.vehicleCategory', 'FOUR_WHEELER')
    expect(body).toHaveProperty('data.pricings.2.price', '250.00')
    expect(body).toHaveProperty('data.pricings.2.durationMinutes', 40)
  })

  it('rejects duplicate category pricing entries', async () => {
    const response = await request(app)
      .put(`/api/v1/centers/${centerId}/services/${serviceId}/pricing`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send([
        {
          vehicleCategory: 'TWO_WHEELER',
          price: 100,
          durationMinutes: 20,
        },
        {
          vehicleCategory: 'TWO_WHEELER',
          price: 120,
          durationMinutes: 25,
        },
      ])

    expect(response.status).toBe(422)
  })

  it('rejects non-positive prices and durations', async () => {
    const response = await request(app)
      .put(`/api/v1/centers/${centerId}/services/${serviceId}/pricing`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send([
        {
          vehicleCategory: 'TWO_WHEELER',
          price: 0,
          durationMinutes: 0,
        },
      ])

    expect(response.status).toBe(422)
  })

  it('updates service description', async () => {
    const response = await request(app)
      .patch(`/api/v1/centers/${centerId}/services/${serviceId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        description: 'Updated fictional basic wash description.',
      })

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        description: 'Updated fictional basic wash description.',
      },
    })
  })

  it('exposes active services through public read-only APIs', async () => {
    const response = await request(app).get(`/api/v1/public/centers/${centerId}/services`)

    expect(response.status).toBe(200)
    const body = parseBody(response.text)

    expect(body).toMatchObject({
      success: true,
      data: [
        {
          id: serviceId,
          name: 'Basic Wash',
          status: 'ACTIVE',
        },
      ],
    })
    expect(body).toHaveProperty('data.0.pricings.0.vehicleCategory', 'TWO_WHEELER')
    expect(body).toHaveProperty('data.0.pricings.0.price', '100.00')
  })

  it('deactivates a service and prevents booking', async () => {
    const response = await request(app)
      .patch(`/api/v1/centers/${centerId}/services/${serviceId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'INACTIVE',
      })

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        status: 'INACTIVE',
      },
    })

    await expect(assertServiceActive(centerId, serviceId, 'TWO_WHEELER')).rejects.toMatchObject({
      statusCode: 409,
      code: 'SERVICE_INACTIVE',
    })
  })

  it('hides inactive services from public APIs', async () => {
    const response = await request(app).get(`/api/v1/public/centers/${centerId}/services`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: [],
    })
  })

  it('rejects a service ID belonging to another center', async () => {
    const response = await request(app)
      .patch(`/api/v1/centers/${otherCenterId}/services/${serviceId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)
      .send({
        status: 'ACTIVE',
      })

    expect(response.status).toBe(404)
  })
})
