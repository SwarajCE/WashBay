import type { BookingStatus, CenterStatus, Role } from '@prisma/client'
import type { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { dateOnlyToUtc } from '../utils/date-time.js'
import { HttpStatus } from '../utils/http-status.js'
import type {
  AdminBookingQueryInput,
  AdminCenterQueryInput,
  AdminCenterStatusInput,
  AdminUserQueryInput,
  UserStatusInput,
} from '../validators/admin.validator.js'

export interface AdminPage<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

export interface AdminUserDetails {
  id: number
  email: string
  name: string
  phone: string | null
  role: Role
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface AdminCenterDetails {
  id: number
  ownerId: number
  name: string
  email: string
  phone: string | null
  address: string
  city: string
  state: string
  postalCode: string
  status: CenterStatus
  createdAt: Date
  updatedAt: Date
  owner: {
    id: number
    name: string
    email: string
  }
}

export interface AdminBookingDetails {
  id: number
  bookingDate: string
  startTime: Date
  endTime: Date
  status: BookingStatus
  serviceName: string
  vehicleCategory: string
  price: string
  customer: {
    id: number
    name: string
    email: string
  }
  washingCenter: {
    id: number
    name: string
    owner: {
      id: number
      name: string
      email: string
    }
  }
}

function resourceNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'RESOURCE_NOT_FOUND',
    'The requested resource was not found.',
  )
}

export async function listAdminUsers(
  input: AdminUserQueryInput,
): Promise<AdminPage<AdminUserDetails>> {
  const where: Prisma.UserWhereInput = {}

  if (input.role !== undefined) {
    where.role = input.role
  }

  if (input.search !== undefined) {
    where.OR = [{ name: { contains: input.search } }, { email: { contains: input.search } }]
  }

  const [totalItems, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
  ])

  return {
    items: users,
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  }
}

export async function updateAdminUserStatus(
  userId: number,
  input: UserStatusInput,
): Promise<AdminUserDetails> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (user === null) {
    throw resourceNotFound()
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      isActive: input.isActive,
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  })
}

export async function listAdminCenters(
  input: AdminCenterQueryInput,
): Promise<AdminPage<AdminCenterDetails>> {
  const where: Prisma.WashingCenterWhereInput = {}

  if (input.status !== undefined) {
    where.status = input.status
  }

  if (input.search !== undefined) {
    where.OR = [{ name: { contains: input.search } }, { city: { contains: input.search } }]
  }

  const [totalItems, centers] = await Promise.all([
    prisma.washingCenter.count({ where }),
    prisma.washingCenter.findMany({
      where,
      select: {
        id: true,
        ownerId: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        postalCode: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
  ])

  return {
    items: centers,
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  }
}

export async function updateAdminCenterStatus(
  centerId: number,
  input: AdminCenterStatusInput,
): Promise<AdminCenterDetails> {
  const center = await prisma.washingCenter.findUnique({
    where: { id: centerId },
    select: {
      id: true,
    },
  })

  if (center === null) {
    throw resourceNotFound()
  }

  return prisma.washingCenter.update({
    where: { id: centerId },
    data: {
      status: input.status,
    },
    select: {
      id: true,
      ownerId: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      postalCode: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  })
}

export async function listAdminBookings(
  input: AdminBookingQueryInput,
): Promise<AdminPage<AdminBookingDetails>> {
  const where: Prisma.BookingWhereInput = {}

  if (input.status !== undefined) {
    where.status = input.status
  }

  if (input.date !== undefined) {
    where.bookingDate = dateOnlyToUtc(input.date)
  }

  const [totalItems, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      select: {
        id: true,
        bookingDate: true,
        startTime: true,
        endTime: true,
        status: true,
        serviceName: true,
        vehicleCategory: true,
        price: true,
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        washingCenter: {
          select: {
            id: true,
            name: true,
            owner: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
  ])

  return {
    items: bookings.map((booking) => ({
      id: booking.id,
      bookingDate: booking.bookingDate.toISOString().slice(0, 10),
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: booking.status,
      serviceName: booking.serviceName,
      vehicleCategory: booking.vehicleCategory,
      price: booking.price.toFixed(2),
      customer: booking.customer,
      washingCenter: booking.washingCenter,
    })),
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  }
}
