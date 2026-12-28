import type { BookingStatus, VehicleCategory } from '@prisma/client'
import type { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { dateOnlyToUtc, formatDateOnly } from '../utils/date-time.js'
import { HttpStatus } from '../utils/http-status.js'
import type { OwnerDashboardQueryInput } from '../validators/dashboard.validator.js'

interface CountItem {
  count: number
}

interface StatusCount extends CountItem {
  status: BookingStatus
}

interface ServiceCount extends CountItem {
  serviceName: string
}

interface VehicleCategoryCount extends CountItem {
  vehicleCategory: VehicleCategory
}

interface TrendCount extends CountItem {
  date: string
}

export interface OwnerDashboardDetails {
  center: {
    id: number
    name: string
  } | null
  totalBookings: number
  todayBookings: number
  upcomingBookings: number
  completedBookings: number
  cancelledBookings: number
  recordedBookingValue: string
  statusCounts: StatusCount[]
  serviceCounts: ServiceCount[]
  vehicleCategoryDistribution: VehicleCategoryCount[]
  dailyTrends: TrendCount[]
  monthlyTrends: Array<{
    month: string
    count: number
  }>
}

function centerNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

function forbidden(): ApplicationError {
  return new ApplicationError(
    HttpStatus.FORBIDDEN,
    'FORBIDDEN',
    'You do not have permission to access this center.',
  )
}

function buildDateWhere(input: OwnerDashboardQueryInput): Prisma.BookingWhereInput {
  const where: Prisma.BookingWhereInput = {}

  if (input.dateFrom !== undefined || input.dateTo !== undefined) {
    where.bookingDate = {}

    if (input.dateFrom !== undefined) {
      where.bookingDate.gte = dateOnlyToUtc(input.dateFrom)
    }
    if (input.dateTo !== undefined) {
      where.bookingDate.lte = dateOnlyToUtc(input.dateTo)
    }
  }

  return where
}

function formatMonth(date: string): string {
  return date.slice(0, 7)
}

export async function getOwnerDashboard(
  ownerId: number,
  input: OwnerDashboardQueryInput,
): Promise<OwnerDashboardDetails> {
  let centerIds: number[]
  let center: {
    id: number
    name: string
  } | null = null

  if (input.centerId !== undefined) {
    const selectedCenter = await prisma.washingCenter.findUnique({
      where: {
        id: input.centerId,
      },
      select: {
        id: true,
        name: true,
        ownerId: true,
      },
    })

    if (selectedCenter === null) {
      throw centerNotFound()
    }

    if (selectedCenter.ownerId !== ownerId) {
      throw forbidden()
    }

    centerIds = [selectedCenter.id]
    center = {
      id: selectedCenter.id,
      name: selectedCenter.name,
    }
  } else {
    const centers = await prisma.washingCenter.findMany({
      where: {
        ownerId,
      },
      select: {
        id: true,
      },
    })
    centerIds = centers.map((item) => item.id)
  }

  if (centerIds.length === 0) {
    return {
      center,
      totalBookings: 0,
      todayBookings: 0,
      upcomingBookings: 0,
      completedBookings: 0,
      cancelledBookings: 0,
      recordedBookingValue: '0.00',
      statusCounts: [],
      serviceCounts: [],
      vehicleCategoryDistribution: [],
      dailyTrends: [],
      monthlyTrends: [],
    }
  }

  const dateWhere = buildDateWhere(input)
  const baseWhere: Prisma.BookingWhereInput = {
    ...dateWhere,
    washingCenterId: {
      in: centerIds,
    },
  }
  const today = dateOnlyToUtc(formatDateOnly(new Date()))

  const [
    totalBookings,
    todayBookings,
    upcomingBookings,
    completedBookings,
    cancelledBookings,
    valueAggregate,
    statusGroups,
    serviceGroups,
    vehicleGroups,
    dailyGroups,
  ] = await Promise.all([
    prisma.booking.count({
      where: baseWhere,
    }),
    prisma.booking.count({
      where: {
        ...baseWhere,
        bookingDate: today,
      },
    }),
    prisma.booking.count({
      where: {
        ...baseWhere,
        status: 'CONFIRMED',
        startTime: {
          gt: new Date(),
        },
      },
    }),
    prisma.booking.count({
      where: {
        ...baseWhere,
        status: 'COMPLETED',
      },
    }),
    prisma.booking.count({
      where: {
        ...baseWhere,
        status: 'CANCELLED',
      },
    }),
    prisma.booking.aggregate({
      where: baseWhere,
      _sum: {
        price: true,
      },
    }),
    prisma.booking.groupBy({
      by: ['status'],
      where: baseWhere,
      _count: {
        id: true,
      },
    }),
    prisma.booking.groupBy({
      by: ['serviceName'],
      where: baseWhere,
      _count: {
        id: true,
      },
      orderBy: {
        serviceName: 'asc',
      },
    }),
    prisma.booking.groupBy({
      by: ['vehicleCategory'],
      where: baseWhere,
      _count: {
        id: true,
      },
      orderBy: {
        vehicleCategory: 'asc',
      },
    }),
    prisma.booking.groupBy({
      by: ['bookingDate'],
      where: baseWhere,
      _count: {
        id: true,
      },
      orderBy: {
        bookingDate: 'asc',
      },
    }),
  ])

  const dailyTrends = dailyGroups.map((item) => ({
    date: formatDateOnly(item.bookingDate),
    count: item._count.id,
  }))
  const monthlyCounts = new Map<string, number>()

  for (const item of dailyTrends) {
    const month = formatMonth(item.date)
    monthlyCounts.set(month, (monthlyCounts.get(month) ?? 0) + item.count)
  }

  return {
    center,
    totalBookings,
    todayBookings,
    upcomingBookings,
    completedBookings,
    cancelledBookings,
    recordedBookingValue: valueAggregate._sum.price?.toFixed(2) ?? '0.00',
    statusCounts: statusGroups.map((item) => ({
      status: item.status,
      count: item._count.id,
    })),
    serviceCounts: serviceGroups.map((item) => ({
      serviceName: item.serviceName,
      count: item._count.id,
    })),
    vehicleCategoryDistribution: vehicleGroups.map((item) => ({
      vehicleCategory: item.vehicleCategory,
      count: item._count.id,
    })),
    dailyTrends,
    monthlyTrends: [...monthlyCounts.entries()]
      .map(([month, count]) => ({ month, count }))
      .sort((left, right) => left.month.localeCompare(right.month)),
  }
}
