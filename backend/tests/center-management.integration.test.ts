import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'center.owner.one@washbay.test',
  'center.owner.two@washbay.test',
  'center.customer@washbay.test',
] as const

const ownerOneCenterName = 'Owner One Test Center'
const ownerTwoCenterName = 'Owner Two Test Center'

let ownerOneId = 0
let ownerTwoId = 0
let customerId = 0
let ownerOneCenterId = 0

const operatingHours = [
  {
    dayOfWeek: 'MONDAY',
    isClosed: false,
    openTime: '08:00',
    closeTime: '18:00',
  },
  {
    dayOfWeek: 'TUESDAY',
    isClosed: true,
    openTime: null,
    closeTime: null,
  },
] as const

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

function centerCreatePayload() {
  return {
    name: ownerOneCenterName,
    description: 'A fictional center created for integration tests.',
    email: 'center.owner.one.contact@washbay.test',
    phone: '+91-5550-1001',
    address: '1 Test Center Road',
    city: 'Test City',
    state: 'Test State',
    postalCode: '100001',
    timezone: 'Asia/Kolkata',
    latitude: 18.5204,
    longitude: 73.8567,
    bayCount: 3,
    operatingHours,
  }
}

beforeAll(async () => {
  await prisma.operatingHours.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [ownerOneCenterName, ownerTwoCenterName],
        },
      },
    },
  })
  await prisma.washBay.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [ownerOneCenterName, ownerTwoCenterName],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: {
      name: {
        in: [ownerOneCenterName, ownerTwoCenterName],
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

  const passwordHash = await bcrypt.hash('CenterTest!2026', 12)
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Center Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Center Owner Two',
      role: Role.CENTER_OWNER,
    },
  })
  const customer = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Center Customer',
      role: Role.CUSTOMER,
    },
  })

  ownerOneId = ownerOne.id
  ownerTwoId = ownerTwo.id
  customerId = customer.id

  await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: ownerTwoCenterName,
      email: 'owner.two.center@washbay.test',
      address: '2 Other Center Road',
      city: 'Other City',
      state: 'Test State',
      postalCode: '200002',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })
})

afterAll(async () => {
  await prisma.operatingHours.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [ownerOneCenterName, ownerTwoCenterName],
        },
      },
    },
  })
  await prisma.washBay.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [ownerOneCenterName, ownerTwoCenterName],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: {
      name: {
        in: [ownerOneCenterName, ownerTwoCenterName],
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

describe('center registration and ownership', () => {
  it('allows a center owner to register a center', async () => {
    const response = await request(app)
      .post('/api/v1/centers')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send(centerCreatePayload())

    const body = parseBody(response.text)
    ownerOneCenterId = getDataId(body)

    expect(response.status).toBe(201)
    expect(body).toMatchObject({
      success: true,
      data: {
        name: ownerOneCenterName,
        email: 'center.owner.one.contact@washbay.test',
        status: 'PENDING',
      },
    })
    expect(body).toHaveProperty('data.operatingHours.0.dayOfWeek', 'MONDAY')
    expect(body).toHaveProperty('data.operatingHours.0.openTime', '08:00')
    expect(body).toHaveProperty('data.operatingHours.0.closeTime', '18:00')
    expect(body).not.toHaveProperty('data.ownerId')
  })

  it('rejects center registration by a customer', async () => {
    const response = await request(app)
      .post('/api/v1/centers')
      .set('Authorization', `Bearer ${tokenFor(customerId, Role.CUSTOMER)}`)
      .send({
        ...centerCreatePayload(),
        name: 'Customer Center',
      })

    expect(response.status).toBe(403)
  })

  it('returns 409 for duplicate center name for the same owner', async () => {
    const response = await request(app)
      .post('/api/v1/centers')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send(centerCreatePayload())

    expect(response.status).toBe(409)
    expect(parseBody(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'CENTER_ALREADY_EXISTS',
      },
    })
  })

  it('rejects mass-assignment fields', async () => {
    const response = await request(app)
      .post('/api/v1/centers')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        ...centerCreatePayload(),
        name: 'Mass Assignment Center',
        ownerId: ownerTwoId,
        status: 'ACTIVE',
      })

    expect(response.status).toBe(422)
  })

  it('rejects invalid operating hours', async () => {
    const response = await request(app)
      .post('/api/v1/centers')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        ...centerCreatePayload(),
        name: 'Invalid Hours Center',
        operatingHours: [
          {
            dayOfWeek: 'MONDAY',
            isClosed: false,
            openTime: '18:00',
            closeTime: '08:00',
          },
        ],
      })

    expect(response.status).toBe(422)
  })

  it('lists only the authenticated owner centers', async () => {
    const response = await request(app)
      .get('/api/v1/centers')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    const body = parseBody(response.text)

    expect(response.status).toBe(200)
    expect(body).toMatchObject({
      success: true,
      data: [
        {
          id: ownerOneCenterId,
          name: ownerOneCenterName,
        },
      ],
    })
  })

  it('returns individual center details', async () => {
    const response = await request(app)
      .get(`/api/v1/centers/${ownerOneCenterId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
    const body = parseBody(response.text)

    expect(body).toMatchObject({
      success: true,
      data: {
        id: ownerOneCenterId,
        name: ownerOneCenterName,
      },
    })
    expect(body).toHaveProperty('data.washBays.0.name', 'Bay 1')
    expect(body).toHaveProperty('data.washBays.0.status', 'ACTIVE')
  })

  it('rejects another owner center details', async () => {
    const response = await request(app)
      .get(`/api/v1/centers/${ownerOneCenterId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(403)
  })
})

describe('center configuration', () => {
  it('updates phone, email and address', async () => {
    const response = await request(app)
      .patch(`/api/v1/centers/${ownerOneCenterId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        phone: '+91-5550-9999',
        email: 'updated.center@washbay.test',
        address: '99 Updated Center Road',
      })

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        phone: '+91-5550-9999',
        email: 'updated.center@washbay.test',
        address: '99 Updated Center Road',
      },
    })
  })

  it('rejects invalid center update fields', async () => {
    const response = await request(app)
      .patch(`/api/v1/centers/${ownerOneCenterId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        email: 'not-an-email',
      })

    expect(response.status).toBe(422)
  })

  it('configures operating hours and available days', async () => {
    const response = await request(app)
      .put(`/api/v1/centers/${ownerOneCenterId}/operating-hours`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send([
        {
          dayOfWeek: 'MONDAY',
          isClosed: false,
          openTime: '07:30',
          closeTime: '20:30',
        },
        {
          dayOfWeek: 'SUNDAY',
          isClosed: true,
          openTime: null,
          closeTime: null,
        },
      ])

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        operatingHours: [
          {
            dayOfWeek: 'MONDAY',
            openTime: '07:30',
            closeTime: '20:30',
          },
          {
            dayOfWeek: 'SUNDAY',
            isClosed: true,
            openTime: null,
            closeTime: null,
          },
        ],
      },
    })
  })

  it('rejects invalid operating-hour updates', async () => {
    const response = await request(app)
      .put(`/api/v1/centers/${ownerOneCenterId}/operating-hours`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send([
        {
          dayOfWeek: 'MONDAY',
          isClosed: false,
          openTime: '20:30',
          closeTime: '07:30',
        },
      ])

    expect(response.status).toBe(422)
  })

  it('sets the number of wash bays', async () => {
    const response = await request(app)
      .put(`/api/v1/centers/${ownerOneCenterId}/bays/count`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        bayCount: 2,
      })

    const body = parseBody(response.text)

    expect(response.status).toBe(200)
    expect(body).toMatchObject({
      success: true,
      data: {
        washBays: [
          {
            name: 'Bay 1',
            status: 'ACTIVE',
          },
          {
            name: 'Bay 2',
            status: 'ACTIVE',
          },
          {
            name: 'Bay 3',
            status: 'INACTIVE',
          },
        ],
      },
    })
  })

  it('activates and deactivates the center', async () => {
    const activateResponse = await request(app)
      .patch(`/api/v1/centers/${ownerOneCenterId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'ACTIVE',
      })

    expect(activateResponse.status).toBe(200)
    expect(parseBody(activateResponse.text)).toMatchObject({
      success: true,
      data: {
        status: 'ACTIVE',
      },
    })

    const deactivateResponse = await request(app)
      .patch(`/api/v1/centers/${ownerOneCenterId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'SUSPENDED',
      })

    expect(deactivateResponse.status).toBe(200)
    expect(parseBody(deactivateResponse.text)).toMatchObject({
      success: true,
      data: {
        status: 'SUSPENDED',
      },
    })
  })
})
