import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'booking.customer.one@washbay.test',
  'booking.customer.two@washbay.test',
  'booking.customer.three@washbay.test',
  'booking.owner.one@washbay.test',
  'booking.owner.two@washbay.test',
] as const

const centerNames = ['Booking Test Center', 'Other Booking Test Center'] as const
const bookingDate = '2030-01-01'

let customerOneId = 0
let customerTwoId = 0
let customerThreeId = 0
let ownerOneId = 0
let ownerTwoId = 0
let centerOneId = 0
let centerTwoId = 0
let bayOneId = 0
let bayTwoId = 0
let centerTwoBayId = 0
let serviceOneId = 0
let serviceTwoId = 0
let serviceTwoPricingId = 0
let createdBookingId = 0
let otherCenterBookingId = 0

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

function bookingPayload(washBayId: number, startTime: string, registrationNumber: string) {
  return {
    centerId: centerOneId,
    serviceId: serviceOneId,
    washBayId,
    vehicleType: 'TWO_WHEELER',
    vehicleRegistrationNumber: registrationNumber,
    date: bookingDate,
    startTime,
  }
}

beforeAll(async () => {
  await prisma.bookingStatusHistory.deleteMany({
    where: {
      booking: {
        washingCenter: {
          name: {
            in: [...centerNames],
          },
        },
      },
    },
  })
  await prisma.booking.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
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

  const passwordHash = await bcrypt.hash('BookingTest!2026', 12)
  const customerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Booking Customer One',
      role: Role.CUSTOMER,
    },
  })
  const customerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Booking Customer Two',
      role: Role.CUSTOMER,
    },
  })
  const customerThree = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Booking Customer Three',
      role: Role.CUSTOMER,
    },
  })
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[3],
      passwordHash,
      name: 'Booking Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[4],
      passwordHash,
      name: 'Booking Owner Two',
      role: Role.CENTER_OWNER,
    },
  })

  customerOneId = customerOne.id
  customerTwoId = customerTwo.id
  customerThreeId = customerThree.id
  ownerOneId = ownerOne.id
  ownerTwoId = ownerTwo.id

  const centerOne = await prisma.washingCenter.create({
    data: {
      ownerId: ownerOneId,
      name: centerNames[0],
      email: 'booking.center.one@washbay.test',
      address: '1 Booking Test Road',
      city: 'Test City',
      state: 'Test State',
      postalCode: '100001',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })
  const centerTwo = await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: centerNames[1],
      email: 'booking.center.two@washbay.test',
      address: '2 Booking Test Road',
      city: 'Test City',
      state: 'Test State',
      postalCode: '100002',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })

  centerOneId = centerOne.id
  centerTwoId = centerTwo.id

  await prisma.operatingHours.create({
    data: {
      washingCenterId: centerOneId,
      dayOfWeek: 'TUESDAY',
      openTime: new Date(Date.UTC(1970, 0, 1, 8)),
      closeTime: new Date(Date.UTC(1970, 0, 1, 20)),
      isClosed: false,
    },
  })

  const bayOne = await prisma.washBay.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Bay 1',
      status: 'ACTIVE',
    },
  })
  const bayTwo = await prisma.washBay.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Bay 2',
      status: 'ACTIVE',
    },
  })
  const centerTwoBay = await prisma.washBay.create({
    data: {
      washingCenterId: centerTwoId,
      name: 'Bay 1',
      status: 'ACTIVE',
    },
  })

  bayOneId = bayOne.id
  bayTwoId = bayTwo.id
  centerTwoBayId = centerTwoBay.id

  const serviceOne = await prisma.service.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Basic Wash',
      status: 'ACTIVE',
    },
  })
  const serviceTwo = await prisma.service.create({
    data: {
      washingCenterId: centerTwoId,
      name: 'Other Basic Wash',
      status: 'ACTIVE',
    },
  })

  serviceOneId = serviceOne.id
  serviceTwoId = serviceTwo.id

  await prisma.servicePricing.create({
    data: {
      serviceId: serviceOneId,
      vehicleCategory: 'TWO_WHEELER',
      price: '100.00',
      durationMinutes: 30,
    },
  })
  const serviceTwoPricing = await prisma.servicePricing.create({
    data: {
      serviceId: serviceTwoId,
      vehicleCategory: 'TWO_WHEELER',
      price: '120.00',
      durationMinutes: 30,
    },
  })

  serviceTwoPricingId = serviceTwoPricing.id

  const otherCenterStart = new Date('2030-01-01T10:00:00.000Z')
  const otherCenterBooking = await prisma.booking.create({
    data: {
      customerId: customerOneId,
      washingCenterId: centerTwoId,
      washBayId: centerTwoBayId,
      serviceId: serviceTwoId,
      servicePricingId: serviceTwoPricingId,
      bookingDate: new Date('2030-01-01T00:00:00.000Z'),
      startTime: otherCenterStart,
      endTime: new Date(otherCenterStart.getTime() + 30 * 60 * 1000),
      vehicleCategory: 'TWO_WHEELER',
      vehicleRegistrationNumber: 'OTHER-CENTER-1',
      serviceName: 'Other Basic Wash',
      price: '120.00',
      durationMinutes: 30,
      status: 'CONFIRMED',
    },
  })
  otherCenterBookingId = otherCenterBooking.id

  await prisma.bookingStatusHistory.create({
    data: {
      bookingId: otherCenterBookingId,
      changedById: customerOneId,
      fromStatus: null,
      toStatus: 'CONFIRMED',
      reason: 'Test booking created',
    },
  })
})

afterAll(async () => {
  await prisma.bookingStatusHistory.deleteMany({
    where: {
      booking: {
        washingCenter: {
          name: {
            in: [...centerNames],
          },
        },
      },
    },
  })
  await prisma.booking.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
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

describe('availability API', () => {
  it('returns database price, duration, and active-bay slots', async () => {
    const response = await request(app).get(
      `/api/v1/availability?centerId=${centerOneId}&date=${bookingDate}&serviceId=${serviceOneId}&vehicleType=TWO_WHEELER`,
    )

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        centerId: centerOneId,
        serviceId: serviceOneId,
        vehicleType: 'TWO_WHEELER',
        price: '100.00',
        durationMinutes: 30,
        bays: [
          {
            bayId: bayOneId,
            bayName: 'Bay 1',
          },
          {
            bayId: bayTwoId,
            bayName: 'Bay 2',
          },
        ],
      },
    })
  })

  it('rejects invalid vehicle compatibility', async () => {
    const response = await request(app).get(
      `/api/v1/availability?centerId=${centerOneId}&date=${bookingDate}&serviceId=${serviceOneId}&vehicleType=THREE_WHEELER`,
    )

    expect(response.status).toBe(422)
  })

  it('rejects invalid date and identifiers', async () => {
    const response = await request(app).get(
      `/api/v1/availability?centerId=0&date=2030-99-99&serviceId=${serviceOneId}&vehicleType=TWO_WHEELER`,
    )

    expect(response.status).toBe(422)
  })
})

describe('booking creation and concurrency', () => {
  it('creates a booking with database price and calculated end time', async () => {
    const response = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
      .send(bookingPayload(bayOneId, '10:00', 'BOOKING-TEST-1'))

    const body = parseBody(response.text)

    expect(response.status).toBe(201)
    expect(body).toMatchObject({
      success: true,
      data: {
        washingCenterId: centerOneId,
        washBayId: bayOneId,
        serviceId: serviceOneId,
        vehicleCategory: 'TWO_WHEELER',
        vehicleRegistrationNumber: 'BOOKING-TEST-1',
        price: '100.00',
        durationMinutes: 30,
        status: 'CONFIRMED',
        statusHistory: [
          {
            fromStatus: null,
            toStatus: 'CONFIRMED',
          },
        ],
      },
    })
    createdBookingId = getDataId(body)
  })

  it('rejects client-submitted price and end time', async () => {
    const response = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
      .send({
        ...bookingPayload(bayOneId, '10:15', 'BOOKING-TEST-2'),
        price: 1,
        endTime: '10:45',
      })

    expect(response.status).toBe(422)
  })

  it('rejects overlapping booking', async () => {
    const response = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
      .send(bookingPayload(bayOneId, '10:15', 'BOOKING-TEST-2'))

    expect(response.status).toBe(409)
    expect(parseBody(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'BOOKING_CONFLICT',
      },
    })
  })

  it('allows an adjacent slot', async () => {
    const response = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
      .send(bookingPayload(bayOneId, '10:30', 'BOOKING-TEST-3'))

    expect(response.status).toBe(201)
  })

  it('allows concurrent bookings on different bays', async () => {
    const [bayOneResponse, bayTwoResponse] = await Promise.all([
      request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
        .send(bookingPayload(bayOneId, '14:00', 'BOOKING-TEST-4')),
      request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
        .send(bookingPayload(bayTwoId, '14:00', 'BOOKING-TEST-5')),
    ])

    expect(bayOneResponse.status).toBe(201)
    expect(bayTwoResponse.status).toBe(201)
  })

  it('allows exactly one concurrent booking for the same bay and time', async () => {
    const [firstResponse, secondResponse] = await Promise.all([
      request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
        .send(bookingPayload(bayOneId, '16:00', 'BOOKING-TEST-6')),
      request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
        .send(bookingPayload(bayOneId, '16:00', 'BOOKING-TEST-7')),
    ])

    const statuses = [firstResponse.status, secondResponse.status].sort()
    expect(statuses).toEqual([201, 409])
  })

  it('makes a cancelled slot reusable', async () => {
    const createResponse = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenFor(customerThreeId, Role.CUSTOMER)}`)
      .send(bookingPayload(bayOneId, '12:00', 'BOOKING-TEST-8'))
    const createBody = parseBody(createResponse.text)
    const bookingId = getDataId(createBody)

    const cancelResponse = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(customerThreeId, Role.CUSTOMER)}`)
      .send({
        reason: 'Test cancellation',
      })

    const reuseResponse = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
      .send(bookingPayload(bayOneId, '12:00', 'BOOKING-TEST-9'))

    expect(createResponse.status).toBe(201)
    expect(cancelResponse.status).toBe(200)
    expect(reuseResponse.status).toBe(201)
  })

  it('rejects unauthenticated booking requests', async () => {
    const response = await request(app)
      .post('/api/v1/bookings')
      .send(bookingPayload(bayOneId, '15:00', 'BOOKING-TEST-10'))

    expect(response.status).toBe(401)
  })
})

describe('customer booking management', () => {
  it('lists only the authenticated customer bookings', async () => {
    const response = await request(app)
      .get('/api/v1/bookings?page=1&limit=10')
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)

    expect(response.status).toBe(200)
    const body = parseBody(response.text)
    expect(body).toMatchObject({
      success: true,
      data: {
        pagination: {
          page: 1,
          limit: 10,
        },
      },
    })
    expect(body).not.toHaveProperty('data.items.0.passwordHash')
  })

  it('allows a customer to view their own booking', async () => {
    const response = await request(app)
      .get(`/api/v1/bookings/${createdBookingId}`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects another customer booking details and cancellation', async () => {
    const detailResponse = await request(app)
      .get(`/api/v1/bookings/${createdBookingId}`)
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
    const cancelResponse = await request(app)
      .patch(`/api/v1/bookings/${createdBookingId}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
      .send({})

    expect(detailResponse.status).toBe(403)
    expect(cancelResponse.status).toBe(403)
  })
})

describe('owner booking management', () => {
  it('lists bookings for owned centers', async () => {
    const response = await request(app)
      .get(
        `/api/v1/owner/bookings?page=1&limit=10&date=${bookingDate}&serviceId=${serviceOneId}&vehicleType=TWO_WHEELER`,
      )
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        pagination: {
          page: 1,
          limit: 10,
        },
      },
    })
  })

  it('allows owner to view own-center booking details', async () => {
    const response = await request(app)
      .get(`/api/v1/owner/bookings/${createdBookingId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
  })

  it('rejects owner access to another owner center booking', async () => {
    const response = await request(app)
      .get(`/api/v1/owner/bookings/${createdBookingId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(403)
  })

  it('allows valid status transitions and rejects invalid transitions', async () => {
    const inProgressResponse = await request(app)
      .patch(`/api/v1/owner/bookings/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'IN_PROGRESS',
      })
    const completedResponse = await request(app)
      .patch(`/api/v1/owner/bookings/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'COMPLETED',
      })
    const invalidResponse = await request(app)
      .patch(`/api/v1/owner/bookings/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        status: 'CANCELLED',
      })

    expect(inProgressResponse.status).toBe(200)
    expect(completedResponse.status).toBe(200)
    expect(invalidResponse.status).toBe(409)
  })

  it('allows owner to cancel confirmed booking', async () => {
    const response = await request(app)
      .patch(`/api/v1/owner/bookings/${otherCenterBookingId}/status`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)
      .send({
        status: 'CANCELLED',
        reason: 'Owner test cancellation',
      })

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        status: 'CANCELLED',
      },
    })
  })
})
