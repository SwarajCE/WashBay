import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'

const testEmails = [
  'public.center.owner.one@washbay.test',
  'public.center.owner.two@washbay.test',
] as const

const centerNames = ['Alpha Wash Center', 'Beta Wash Center', 'Inactive Wash Center'] as const

let ownerOneId = 0
let ownerTwoId = 0
let alphaCenterId = 0
let betaCenterId = 0
let inactiveCenterId = 0

function parseBody(responseText: string): unknown {
  return JSON.parse(responseText)
}

function databaseTime(hour: number, minute = 0): Date {
  return new Date(Date.UTC(1970, 0, 1, hour, minute))
}

beforeAll(async () => {
  await prisma.servicePricing.deleteMany({
    where: {
      service: {
        washingCenter: {
          name: {
            in: [...centerNames],
          },
        },
      },
    },
  })
  await prisma.service.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
  await prisma.washBay.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
  await prisma.operatingHours.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: {
      name: {
        in: [...centerNames],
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

  const passwordHash = await bcrypt.hash('PublicCenter!2026', 12)
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Public Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Public Owner Two',
      role: Role.CENTER_OWNER,
    },
  })

  ownerOneId = ownerOne.id
  ownerTwoId = ownerTwo.id

  const alphaCenter = await prisma.washingCenter.create({
    data: {
      ownerId: ownerOneId,
      name: centerNames[0],
      description: 'Alpha fictional wash center.',
      email: 'alpha.center@washbay.test',
      phone: '+91-5550-1001',
      address: '1 Location One Road',
      city: 'City One',
      state: 'State One',
      postalCode: '100001',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
    },
  })
  const betaCenter = await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: centerNames[1],
      description: 'Beta fictional wash center.',
      email: 'beta.center@washbay.test',
      phone: '+91-5550-1002',
      address: '2 Location Two Road',
      city: 'City Two',
      state: 'State Two',
      postalCode: '200002',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
    },
  })
  const inactiveCenter = await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: centerNames[2],
      email: 'inactive.center@washbay.test',
      address: '3 Inactive Road',
      city: 'City Three',
      state: 'State Three',
      postalCode: '300003',
      timezone: 'Asia/Kolkata',
      status: 'SUSPENDED',
    },
  })

  alphaCenterId = alphaCenter.id
  betaCenterId = betaCenter.id
  inactiveCenterId = inactiveCenter.id

  await prisma.operatingHours.create({
    data: {
      washingCenterId: alphaCenterId,
      dayOfWeek: 'MONDAY',
      openTime: databaseTime(8),
      closeTime: databaseTime(18),
      isClosed: false,
    },
  })
  await prisma.operatingHours.create({
    data: {
      washingCenterId: betaCenterId,
      dayOfWeek: 'TUESDAY',
      openTime: databaseTime(9),
      closeTime: databaseTime(17),
      isClosed: false,
    },
  })

  await prisma.washBay.createMany({
    data: [
      {
        washingCenterId: alphaCenterId,
        name: 'Bay 1',
        status: 'ACTIVE',
      },
      {
        washingCenterId: alphaCenterId,
        name: 'Bay 2',
        status: 'ACTIVE',
      },
      {
        washingCenterId: alphaCenterId,
        name: 'Bay 3',
        status: 'INACTIVE',
      },
      {
        washingCenterId: betaCenterId,
        name: 'Bay 1',
        status: 'ACTIVE',
      },
    ],
  })

  const basicWash = await prisma.service.create({
    data: {
      washingCenterId: alphaCenterId,
      name: 'Basic Wash',
      description: 'Fictional basic wash.',
      status: 'ACTIVE',
    },
  })
  const premiumWash = await prisma.service.create({
    data: {
      washingCenterId: betaCenterId,
      name: 'Premium Wash',
      description: 'Fictional premium wash.',
      status: 'ACTIVE',
    },
  })

  await prisma.servicePricing.createMany({
    data: [
      {
        serviceId: basicWash.id,
        vehicleCategory: 'TWO_WHEELER',
        price: '100.00',
        durationMinutes: 20,
      },
      {
        serviceId: basicWash.id,
        vehicleCategory: 'FOUR_WHEELER',
        price: '250.00',
        durationMinutes: 40,
      },
      {
        serviceId: premiumWash.id,
        vehicleCategory: 'FOUR_WHEELER',
        price: '300.00',
        durationMinutes: 50,
      },
    ],
  })
})

afterAll(async () => {
  await prisma.servicePricing.deleteMany({
    where: {
      service: {
        washingCenter: {
          name: {
            in: [...centerNames],
          },
        },
      },
    },
  })
  await prisma.service.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
  await prisma.washBay.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
  await prisma.operatingHours.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
  await prisma.washingCenter.deleteMany({
    where: {
      name: {
        in: [...centerNames],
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

describe('public washing center discovery', () => {
  it('paginates active centers and sorts by name', async () => {
    const response = await request(app).get('/api/v1/public/centers?page=1&limit=1&sort=name_asc')

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
        pagination: {
          page: 1,
          limit: 1,
          totalItems: 2,
          totalPages: 2,
        },
      },
    })
  })

  it('searches by center name', async () => {
    const response = await request(app).get('/api/v1/public/centers?search=Alpha')

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
      },
    })
  })

  it('filters by city and location', async () => {
    const cityResponse = await request(app).get('/api/v1/public/centers?city=City%20One')
    const locationResponse = await request(app).get(
      '/api/v1/public/centers?location=Location%20One',
    )

    expect(cityResponse.status).toBe(200)
    expect(locationResponse.status).toBe(200)
    expect(parseBody(cityResponse.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
      },
    })
    expect(parseBody(locationResponse.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
      },
    })
  })

  it('filters by vehicle category and available service', async () => {
    const categoryResponse = await request(app).get(
      '/api/v1/public/centers?vehicleCategory=TWO_WHEELER',
    )
    const serviceResponse = await request(app).get(
      '/api/v1/public/centers?serviceName=Basic%20Wash',
    )

    expect(categoryResponse.status).toBe(200)
    expect(serviceResponse.status).toBe(200)
    expect(parseBody(categoryResponse.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
      },
    })
    expect(parseBody(serviceResponse.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
      },
    })
  })

  it('filters by operating day and time', async () => {
    const response = await request(app).get(
      '/api/v1/public/centers?operatingDay=MONDAY&operatingTime=10%3A00',
    )

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
          },
        ],
      },
    })
  })

  it('sorts by minimum price', async () => {
    const ascendingResponse = await request(app).get('/api/v1/public/centers?sort=price_asc')
    const descendingResponse = await request(app).get('/api/v1/public/centers?sort=price_desc')

    expect(ascendingResponse.status).toBe(200)
    expect(descendingResponse.status).toBe(200)
    expect(parseBody(ascendingResponse.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Alpha Wash Center',
            minimumPrice: '100.00',
          },
          {
            name: 'Beta Wash Center',
            minimumPrice: '300.00',
          },
        ],
      },
    })
    expect(parseBody(descendingResponse.text)).toMatchObject({
      success: true,
      data: {
        items: [
          {
            name: 'Beta Wash Center',
            minimumPrice: '300.00',
          },
          {
            name: 'Alpha Wash Center',
            minimumPrice: '100.00',
          },
        ],
      },
    })
  })

  it('returns public center details without owner information', async () => {
    const response = await request(app).get(`/api/v1/public/centers/${alphaCenterId}`)

    const body = parseBody(response.text)

    expect(response.status).toBe(200)
    expect(body).toMatchObject({
      success: true,
      data: {
        id: alphaCenterId,
        name: 'Alpha Wash Center',
        email: 'alpha.center@washbay.test',
        phone: '+91-5550-1001',
        address: '1 Location One Road',
        city: 'City One',
        activeBayCount: 2,
      },
    })
    expect(body).toHaveProperty('data.services.0.name', 'Basic Wash')
    expect(body).toHaveProperty('data.services.0.pricings.0.vehicleCategory', 'TWO_WHEELER')
    expect(body).toHaveProperty('data.services.0.pricings.0.price', '100.00')
    expect(body).toHaveProperty('data.services.0.pricings.0.durationMinutes', 20)
    expect(body).toHaveProperty('data.services.0.pricings.1.vehicleCategory', 'FOUR_WHEELER')
    expect(body).toHaveProperty('data.services.0.pricings.1.price', '250.00')
    expect(body).not.toHaveProperty('data.ownerId')
  })

  it('does not expose inactive centers', async () => {
    const listResponse = await request(app).get('/api/v1/public/centers')
    const detailResponse = await request(app).get(`/api/v1/public/centers/${inactiveCenterId}`)

    expect(listResponse.status).toBe(200)
    expect(detailResponse.status).toBe(404)
    expect(parseBody(listResponse.text)).not.toHaveProperty(
      'data.items.0.name',
      'Inactive Wash Center',
    )
  })

  it('rejects invalid discovery query values', async () => {
    const response = await request(app).get(
      '/api/v1/public/centers?vehicleCategory=UNKNOWN&limit=0',
    )

    expect(response.status).toBe(422)
    expect(parseBody(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
      },
    })
  })
})
