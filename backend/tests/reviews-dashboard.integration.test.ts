import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'dashboard.customer.one@washbay.test',
  'dashboard.customer.two@washbay.test',
  'dashboard.owner.one@washbay.test',
  'dashboard.owner.two@washbay.test',
  'dashboard.admin@washbay.test',
] as const

const centerNames = ['Dashboard Center One', 'Dashboard Center Two'] as const
const historicalDate = '2030-01-01'

let customerOneId = 0
let customerTwoId = 0
let ownerOneId = 0
let ownerTwoId = 0
let adminId = 0
let centerOneId = 0
let centerTwoId = 0
let completedBookingId = 0
let confirmedBookingId = 0

function tokenFor(userId: number, role: Role): string {
  return signAccessToken({ userId, role })
}

function parseBody(responseText: string): unknown {
  return JSON.parse(responseText)
}

function utcDateOnly(value: string): Date {
  const [yearText, monthText, dayText] = value.split('-')
  return new Date(Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText)))
}

beforeAll(async () => {
  await prisma.review.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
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

  const passwordHash = await bcrypt.hash('DashboardTest!2026', 12)
  const customerOne = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Dashboard Customer One',
      role: Role.CUSTOMER,
    },
  })
  const customerTwo = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Dashboard Customer Two',
      role: Role.CUSTOMER,
    },
  })
  const ownerOne = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Dashboard Owner One',
      role: Role.CENTER_OWNER,
    },
  })
  const ownerTwo = await prisma.user.create({
    data: {
      email: testEmails[3],
      passwordHash,
      name: 'Dashboard Owner Two',
      role: Role.CENTER_OWNER,
    },
  })
  const admin = await prisma.user.create({
    data: {
      email: testEmails[4],
      passwordHash,
      name: 'Dashboard Admin',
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
      name: centerNames[0],
      email: 'dashboard.center.one@washbay.test',
      address: '1 Dashboard Road',
      city: 'Dashboard City',
      state: 'Dashboard State',
      postalCode: '100001',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })
  const centerTwo = await prisma.washingCenter.create({
    data: {
      ownerId: ownerTwoId,
      name: centerNames[1],
      email: 'dashboard.center.two@washbay.test',
      address: '2 Dashboard Road',
      city: 'Dashboard City',
      state: 'Dashboard State',
      postalCode: '100002',
      timezone: 'UTC',
      status: 'ACTIVE',
    },
  })

  centerOneId = centerOne.id
  centerTwoId = centerTwo.id

  const bayOne = await prisma.washBay.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Bay 1',
      status: 'ACTIVE',
    },
  })
  const bayTwo = await prisma.washBay.create({
    data: {
      washingCenterId: centerTwoId,
      name: 'Bay 1',
      status: 'ACTIVE',
    },
  })
  const serviceOne = await prisma.service.create({
    data: {
      washingCenterId: centerOneId,
      name: 'Dashboard Basic Wash',
      status: 'ACTIVE',
    },
  })
  const serviceTwo = await prisma.service.create({
    data: {
      washingCenterId: centerTwoId,
      name: 'Dashboard Premium Wash',
      status: 'ACTIVE',
    },
  })
  const pricingOne = await prisma.servicePricing.create({
    data: {
      serviceId: serviceOne.id,
      vehicleCategory: 'TWO_WHEELER',
      price: '100.00',
      durationMinutes: 20,
    },
  })
  const pricingTwo = await prisma.servicePricing.create({
    data: {
      serviceId: serviceTwo.id,
      vehicleCategory: 'FOUR_WHEELER',
      price: '300.00',
      durationMinutes: 50,
    },
  })

  const completedStart = new Date('2030-01-01T10:00:00.000Z')
  const completed = await prisma.booking.create({
    data: {
      customerId: customerOneId,
      washingCenterId: centerOneId,
      washBayId: bayOne.id,
      serviceId: serviceOne.id,
      servicePricingId: pricingOne.id,
      bookingDate: utcDateOnly(historicalDate),
      startTime: completedStart,
      endTime: new Date(completedStart.getTime() + 20 * 60 * 1000),
      vehicleCategory: 'TWO_WHEELER',
      vehicleRegistrationNumber: 'DASH-COMPLETE-1',
      serviceName: serviceOne.name,
      price: '100.00',
      durationMinutes: 20,
      status: 'COMPLETED',
    },
  })
  completedBookingId = completed.id

  const confirmedStart = new Date('2030-01-01T12:00:00.000Z')
  const confirmed = await prisma.booking.create({
    data: {
      customerId: customerOneId,
      washingCenterId: centerOneId,
      washBayId: bayOne.id,
      serviceId: serviceOne.id,
      servicePricingId: pricingOne.id,
      bookingDate: utcDateOnly(historicalDate),
      startTime: confirmedStart,
      endTime: new Date(confirmedStart.getTime() + 20 * 60 * 1000),
      vehicleCategory: 'TWO_WHEELER',
      vehicleRegistrationNumber: 'DASH-CONFIRM-1',
      serviceName: serviceOne.name,
      price: '100.00',
      durationMinutes: 20,
      status: 'CONFIRMED',
    },
  })
  confirmedBookingId = confirmed.id

  const cancelledStart = new Date('2030-01-01T14:00:00.000Z')
  await prisma.booking.create({
    data: {
      customerId: customerTwoId,
      washingCenterId: centerOneId,
      washBayId: bayOne.id,
      serviceId: serviceOne.id,
      servicePricingId: pricingOne.id,
      bookingDate: utcDateOnly(historicalDate),
      startTime: cancelledStart,
      endTime: new Date(cancelledStart.getTime() + 20 * 60 * 1000),
      vehicleCategory: 'TWO_WHEELER',
      vehicleRegistrationNumber: 'DASH-CANCEL-1',
      serviceName: serviceOne.name,
      price: '100.00',
      durationMinutes: 20,
      status: 'CANCELLED',
    },
  })

  const centerTwoStart = new Date('2030-01-01T16:00:00.000Z')
  await prisma.booking.create({
    data: {
      customerId: customerTwoId,
      washingCenterId: centerTwoId,
      washBayId: bayTwo.id,
      serviceId: serviceTwo.id,
      servicePricingId: pricingTwo.id,
      bookingDate: utcDateOnly(historicalDate),
      startTime: centerTwoStart,
      endTime: new Date(centerTwoStart.getTime() + 50 * 60 * 1000),
      vehicleCategory: 'FOUR_WHEELER',
      vehicleRegistrationNumber: 'DASH-CENTER-2',
      serviceName: serviceTwo.name,
      price: '300.00',
      durationMinutes: 50,
      status: 'CONFIRMED',
    },
  })
})

afterAll(async () => {
  await prisma.review.deleteMany({
    where: {
      washingCenter: {
        name: {
          in: [...centerNames],
        },
      },
    },
  })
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

describe('customer reviews', () => {
  it('allows a customer to review a completed own booking', async () => {
    const response = await request(app)
      .post(`/api/v1/bookings/${completedBookingId}/review`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
      .send({
        rating: 5,
        feedback: 'Excellent fictional wash.',
      })

    expect(response.status).toBe(201)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        bookingId: completedBookingId,
        rating: 5,
        feedback: 'Excellent fictional wash.',
      },
    })
  })

  it('rejects a second review for the same booking', async () => {
    const response = await request(app)
      .post(`/api/v1/bookings/${completedBookingId}/review`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
      .send({
        rating: 4,
      })

    expect(response.status).toBe(409)
  })

  it('rejects review of a confirmed booking', async () => {
    const response = await request(app)
      .post(`/api/v1/bookings/${confirmedBookingId}/review`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
      .send({
        rating: 4,
      })

    expect(response.status).toBe(409)
  })

  it('rejects another customer and owner review attempts', async () => {
    const customerResponse = await request(app)
      .post(`/api/v1/bookings/${completedBookingId}/review`)
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
      .send({
        rating: 3,
      })
    const ownerResponse = await request(app)
      .post(`/api/v1/bookings/${completedBookingId}/review`)
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)
      .send({
        rating: 3,
      })

    expect(customerResponse.status).toBe(403)
    expect(ownerResponse.status).toBe(403)
  })

  it('rejects invalid rating', async () => {
    const response = await request(app)
      .post(`/api/v1/bookings/${confirmedBookingId}/review`)
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
      .send({
        rating: 6,
      })

    expect(response.status).toBe(422)
  })

  it('returns public center reviews with average and count', async () => {
    const response = await request(app).get(`/api/v1/public/centers/${centerOneId}/reviews`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        averageRating: 5,
        reviewCount: 1,
        items: [
          {
            rating: 5,
            feedback: 'Excellent fictional wash.',
            customerName: 'Dashboard Customer One',
          },
        ],
      },
    })
  })
})

describe('owner dashboard', () => {
  it('returns filtered statistics for an owned center', async () => {
    const response = await request(app)
      .get(
        `/api/v1/owner/dashboard?centerId=${centerOneId}&dateFrom=${historicalDate}&dateTo=${historicalDate}`,
      )
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        center: {
          id: centerOneId,
          name: 'Dashboard Center One',
        },
        totalBookings: 3,
        completedBookings: 1,
        cancelledBookings: 1,
        recordedBookingValue: '300.00',
        serviceCounts: [
          {
            serviceName: 'Dashboard Basic Wash',
            count: 3,
          },
        ],
        vehicleCategoryDistribution: [
          {
            vehicleCategory: 'TWO_WHEELER',
            count: 3,
          },
        ],
      },
    })
  })

  it('rejects another owner center filter', async () => {
    const response = await request(app)
      .get(`/api/v1/owner/dashboard?centerId=${centerOneId}`)
      .set('Authorization', `Bearer ${tokenFor(ownerTwoId, Role.CENTER_OWNER)}`)

    expect(response.status).toBe(403)
  })

  it('rejects customer dashboard access', async () => {
    const response = await request(app)
      .get('/api/v1/owner/dashboard')
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)

    expect(response.status).toBe(403)
  })
})

describe('admin dashboard', () => {
  it('returns platform statistics for an admin', async () => {
    const response = await request(app)
      .get('/api/v1/admin/dashboard?page=1&limit=10&topLimit=5')
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        totalCustomers: 2,
        totalOwners: 2,
        totalCenters: 2,
        activeCenters: 2,
        totalBookings: 4,
        recordedBookingValue: '600.00',
        recentBookings: {
          pagination: {
            page: 1,
            limit: 10,
            totalItems: 4,
            totalPages: 1,
          },
        },
        topPerformingCenters: [
          {
            centerId: centerOneId,
            centerName: 'Dashboard Center One',
            bookingCount: 3,
            recordedBookingValue: '300.00',
          },
          {
            centerId: centerTwoId,
            centerName: 'Dashboard Center Two',
            bookingCount: 1,
            recordedBookingValue: '300.00',
          },
        ],
      },
    })
  })

  it('rejects customer and owner admin dashboard access', async () => {
    const customerResponse = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${tokenFor(customerOneId, Role.CUSTOMER)}`)
    const ownerResponse = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${tokenFor(ownerOneId, Role.CENTER_OWNER)}`)

    expect(customerResponse.status).toBe(403)
    expect(ownerResponse.status).toBe(403)
  })
})
