import type { BookingStatus } from '@prisma/client'

import { prisma } from '../config/database.js'
import type { AdminDashboardQueryInput } from '../validators/dashboard.validator.js'

export interface AdminDashboardDetails {
  totalCustomers: number
  totalOwners: number
  totalCenters: number
  activeCenters: number
  totalBookings: number
  bookingStatusStatistics: Array<{
    status: BookingStatus
    count: number
  }>
  recordedBookingValue: string
  recentBookings: {
    items: Array<{
      id: number
      bookingDate: string
      startTime: Date
      endTime: Date
      status: BookingStatus
      serviceName: string
      vehicleCategory: string
      price: string
      customerName: string
      centerName: string
    }>
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
  }
  topPerformingCenters: Array<{
    centerId: number
    centerName: string
    bookingCount: number
    recordedBookingValue: string
  }>
}

export async function getAdminDashboard(
  input: AdminDashboardQueryInput,
): Promise<AdminDashboardDetails> {
  const [
    totalCustomers,
    totalOwners,
    totalCenters,
    activeCenters,
    totalBookings,
    statusGroups,
    valueAggregate,
    recentBookingCount,
    recentBookings,
    topCenterGroups,
  ] = await Promise.all([
    prisma.user.count({
      where: {
        role: 'CUSTOMER',
      },
    }),
    prisma.user.count({
      where: {
        role: 'CENTER_OWNER',
      },
    }),
    prisma.washingCenter.count(),
    prisma.washingCenter.count({
      where: {
        status: 'ACTIVE',
      },
    }),
    prisma.booking.count(),
    prisma.booking.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
    }),
    prisma.booking.aggregate({
      _sum: {
        price: true,
      },
    }),
    prisma.booking.count(),
    prisma.booking.findMany({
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
            name: true,
          },
        },
        washingCenter: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.booking.groupBy({
      by: ['washingCenterId'],
      _count: {
        id: true,
      },
      _sum: {
        price: true,
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: input.topLimit,
    }),
  ])

  const topCenterIds = topCenterGroups.map((item) => item.washingCenterId)
  const topCenters = await prisma.washingCenter.findMany({
    where: {
      id: {
        in: topCenterIds,
      },
    },
    select: {
      id: true,
      name: true,
    },
  })
  const centerNames = new Map(topCenters.map((center) => [center.id, center.name]))

  return {
    totalCustomers,
    totalOwners,
    totalCenters,
    activeCenters,
    totalBookings,
    bookingStatusStatistics: statusGroups.map((item) => ({
      status: item.status,
      count: item._count.id,
    })),
    recordedBookingValue: valueAggregate._sum.price?.toFixed(2) ?? '0.00',
    recentBookings: {
      items: recentBookings.map((booking) => ({
        id: booking.id,
        bookingDate: booking.bookingDate.toISOString().slice(0, 10),
        startTime: booking.startTime,
        endTime: booking.endTime,
        status: booking.status,
        serviceName: booking.serviceName,
        vehicleCategory: booking.vehicleCategory,
        price: booking.price.toFixed(2),
        customerName: booking.customer.name,
        centerName: booking.washingCenter.name,
      })),
      pagination: {
        page: input.page,
        limit: input.limit,
        totalItems: recentBookingCount,
        totalPages: Math.ceil(recentBookingCount / input.limit),
      },
    },
    topPerformingCenters: topCenterGroups.map((item) => ({
      centerId: item.washingCenterId,
      centerName: centerNames.get(item.washingCenterId) ?? 'Unknown center',
      bookingCount: item._count.id,
      recordedBookingValue: item._sum.price?.toFixed(2) ?? '0.00',
    })),
  }
}
