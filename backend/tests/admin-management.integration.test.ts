import { Role } from '@prisma/client'
import bcrypt from 'bcrypt'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { signAccessToken } from '../src/utils/jwt.js'

const testEmails = [
  'admin.management.admin@washbay.test',
  'admin.management.owner@washbay.test',
  'admin.management.customer@washbay.test',
  'admin.management.customer.two@washbay.test',
] as const

const centerName = 'Admin Management Test Center'

let adminId = 0
let ownerId = 0
let customerId = 0
let customerTwoId = 0
let centerId = 0

function tokenFor(userId: number, role: Role): string {
  return signAccessToken({ userId, role })
}

function parseBody(responseText: string): unknown {
  return JSON.parse(responseText)
}

beforeAll(async () => {
  await prisma.washingCenter.deleteMany({
    where: {
      name: centerName,
    },
  })
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [...testEmails],
      },
    },
  })

  const passwordHash = await bcrypt.hash('AdminManagement!2026', 12)
  const admin = await prisma.user.create({
    data: {
      email: testEmails[0],
      passwordHash,
      name: 'Admin Management',
      role: Role.ADMIN,
    },
  })
  const owner = await prisma.user.create({
    data: {
      email: testEmails[1],
      passwordHash,
      name: 'Admin Owner',
      role: Role.CENTER_OWNER,
    },
  })
  const customer = await prisma.user.create({
    data: {
      email: testEmails[2],
      passwordHash,
      name: 'Admin Customer',
      role: Role.CUSTOMER,
    },
  })
  const customerTwo = await prisma.user.create({
    data: {
      email: testEmails[3],
      passwordHash,
      name: 'Admin Customer Two',
      role: Role.CUSTOMER,
    },
  })

  adminId = admin.id
  ownerId = owner.id
  customerId = customer.id
  customerTwoId = customerTwo.id

  const center = await prisma.washingCenter.create({
    data: {
      ownerId,
      name: centerName,
      email: 'admin.management.center@washbay.test',
      address: '1 Admin Test Road',
      city: 'Test City',
      state: 'Test State',
      postalCode: '100001',
      timezone: 'UTC',
      status: 'PENDING',
    },
  })
  centerId = center.id
})

afterAll(async () => {
  await prisma.washingCenter.deleteMany({
    where: {
      name: centerName,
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

describe('admin management APIs', () => {
  it('allows ADMIN to list and deactivate users', async () => {
    const listResponse = await request(app)
      .get('/api/v1/admin/users?page=1&limit=100&role=CUSTOMER')
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)
    const updateResponse = await request(app)
      .patch(`/api/v1/admin/users/${customerId}/status`)
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)
      .send({
        isActive: false,
      })

    expect(listResponse.status).toBe(200)
    expect(updateResponse.status).toBe(200)
    expect(parseBody(updateResponse.text)).toMatchObject({
      success: true,
      data: {
        id: customerId,
        isActive: false,
      },
    })
  })

  it('allows ADMIN to activate a center', async () => {
    const response = await request(app)
      .patch(`/api/v1/admin/centers/${centerId}/status`)
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)
      .send({
        status: 'ACTIVE',
      })

    expect(response.status).toBe(200)
    expect(parseBody(response.text)).toMatchObject({
      success: true,
      data: {
        id: centerId,
        status: 'ACTIVE',
      },
    })
  })

  it('rejects customer and owner access', async () => {
    const customerResponse = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${tokenFor(customerTwoId, Role.CUSTOMER)}`)
    const ownerResponse = await request(app)
      .get('/api/v1/admin/centers')
      .set('Authorization', `Bearer ${tokenFor(ownerId, Role.CENTER_OWNER)}`)

    expect(customerResponse.status).toBe(403)
    expect(ownerResponse.status).toBe(403)
  })

  it('lists platform bookings', async () => {
    const response = await request(app)
      .get('/api/v1/admin/bookings?page=1&limit=10')
      .set('Authorization', `Bearer ${tokenFor(adminId, Role.ADMIN)}`)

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
})
