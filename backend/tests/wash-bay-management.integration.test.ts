import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { assertBayAvailableForBooking } from '../src/services/wash-bay.service.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'bay.owner.one@washbay.test',
  'bay.owner.two@washbay.test',
  'bay.customer@washbay.test',
] as const

const centerName = 'Bay Management Test Center'
const otherCenterName = 'Other Bay Management Test Center'

let ownerOneId = 0
let ownerTwoId = 0
let customerId = 0
let centerId = 0
let otherCenterId = 0
let historyBayId = 0
let inactiveBayId = 0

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
  await prisma.booking.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [centerName, otherCenterName],
        },
      },
    },
  })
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
  await prisma.washBay.deleteMany({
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

  const passwordHash = await bcrypt.hash('BayTest!2026', 12)
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Bay Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Bay Owner Two',
      role: Role.CENTER_OWNER,
    },
  })
  const customer = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Bay Customer',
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
      email: 'bay.center@washbay.test',
      address: '1 Bay Test Road',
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
      email: 'other.bay.center@washbay.test',
      address: '2 Bay Test Road',
      city: 'Test City',
      state: 'Test State',
      postalCode: '100002',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })

  centerId = center.id
  otherCenterId = otherCenter.id

  const historyBay = await prisma.washBay.create({
    data: {
      washingCenterId: centerId,
      name: 'Bay 1',
      status: 'ACTIVE',
    },
  })
  historyBayId = historyBay.id

  const service = await prisma.service.create({
    data: {
      washingCenterId: centerId,
      name: 'Bay Test Service',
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

  await prisma.booking.create({
    data: {
      customerId,
      washingCenterId: centerId,
      washBayId: historyBayId,
      serviceId: service.id,
      servicePricingId: pricing.id,
      bookingDate: new Date('2030-01-01T00:00:00.000Z'),
      startTime,
      endTime: new Date(startTime.getTime() + 30 * 60 * 1000),
      vehicleCategory: 'FOUR_WHEELER',
      vehicleRegistrationNumber: 'BAY-TEST-1001',
      serviceName: service.name,
      price: '500.00',
      durationMinutes: 30,
      status: 'CONFIRMED',
    },
  })
})

afterAll(async () => {
  await prisma.booking.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [centerName, otherCenterName],
        },
      },
    },
  })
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
  await prisma.washBay.deleteMany({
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

describe('individual wash bay management', () => {
  it('adds a bay with an automatically assigned unique number', async () => {
    const response = await request(app)
      .post(`/api/v1/centers/${centerId}/bays`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        description: 'A fictional test bay.',
      })

    const body = parseBody(response.text)

    expect(response.status).toBe(201)
    expect(body).toMatchObject({
      success: true,
      data: {
        washingCenterId: centerId,
        name: 'Bay 2',
        status: 'ACTIVE',
        availability: 'AVAILABLE',
      },
    })
    inactiveBayId = getDataId(body)
  })

  it('rejects duplicate bay names within a center', async () => {
    const response = await request(app)
      .post(`/api/v1/centers/${centerId}/bays`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        name: 'Bay 1',
      })

    expect(response.status).toBe(409)
  })

  it('rejects customer and other-owner access', async () => {
    const customerResponse = await request(app)
      .get(`/api/v1/centers/${centerId}/bays`)
      .set('Authorization', `Bearer ${tokenFor(customerId, Role.CUSTOMER)}`)

    const ownerResponse = await request(app)
      .get(`/api/v1/centers/${centerId}/bays`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(customerResponse.status).toBe(403)
    expect(ownerResponse.status).toBe(403)
  })

  it('lists bay IDs and availability', async () => {
    const response = await request(app)
      .get(`/api/v1/centers/${centerId}/bays`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: [
        {
          id: historyBayId,
          name: 'Bay 1',
          availability: 'AVAILABLE',
        },
        {
          id: inactiveBayId,
          name: 'Bay 2',
          availability: 'AVAILABLE',
        },
      ],
    })
  })

  it('deactivates a bay and prevents booking availability', async () => {
    const response = await request(app)
      .patch(`/api/v1/centers/${centerId}/bays/${inactiveBayId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'INACTIVE',
      })

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        id: inactiveBayId,
        status: 'INACTIVE',
        availability: 'UNAVAILABLE',
      },
    })

    await expect(assertBayAvailableForBooking(centerId, inactiveBayId)).rejects.toMatchObject({
      statusCode: 409,
      code: 'WASH_BAY_UNAVAILABLE',
    })
  })

  it('deletes a bay without booking history', async () => {
    const response = await request(app)
      .delete(`/api/v1/centers/${centerId}/bays/${inactiveBayId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        deleted: true,
      },
    })
  })

  it('prevents deletion of a bay with booking history', async () => {
    const response = await request(app)
      .delete(`/api/v1/centers/${centerId}/bays/${historyBayId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(409)
    expect(parseBody(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'WASH_BAY_HAS_BOOKING_HISTORY',
      },
    })
  })

  it('rejects a bay ID belonging to another center', async () => {
    const response = await request(app)
      .delete(`/api/v1/centers/${otherCenterId}/bays/${historyBayId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(404)
  })
})
