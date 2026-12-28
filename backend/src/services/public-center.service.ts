import type { VehicleCategory } from '@prisma/client'
import type { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'
import type { PublicCenterQueryInput } from '../validators/public-center.validator.js'

interface PublicServicePricing {
  id: number
  vehicleCategory: VehicleCategory
  price: string
  durationMinutes: number
}

interface PublicService {
  id: number
  name: string
  description: string | null
  pricings: PublicServicePricing[]
}

export interface PublicCenterDetails {
  id: number
  name: string
  description: string | null
  email: string
  phone: string | null
  address: string
  city: string
  state: string
  postalCode: string
  timezone: string
  latitude: string | null
  longitude: string | null
  operatingHours: Array<{
    dayOfWeek: string
    openTime: string | null
    closeTime: string | null
    isClosed: boolean
  }>
  activeBayCount: number
  services: PublicService[]
  minimumPrice: string | null
}

export interface PublicCenterPage {
  items: PublicCenterDetails[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

const publicCenterSelect = {
  id: true,
  name: true,
  description: true,
  email: true,
  phone: true,
  address: true,
  city: true,
  state: true,
  postalCode: true,
  timezone: true,
  latitude: true,
  longitude: true,
  operatingHours: {
    select: {
      dayOfWeek: true,
      openTime: true,
      closeTime: true,
      isClosed: true,
    },
    orderBy: {
      dayOfWeek: 'asc',
    },
  },
  services: {
    where: {
      status: 'ACTIVE',
    },
    select: {
      id: true,
      name: true,
      description: true,
      pricings: {
        select: {
          id: true,
          vehicleCategory: true,
          price: true,
          durationMinutes: true,
        },
        orderBy: {
          vehicleCategory: 'asc',
        },
      },
    },
    orderBy: {
      name: 'asc',
    },
  },
  _count: {
    select: {
      washBays: {
        where: {
          status: 'ACTIVE',
        },
      },
    },
  },
} satisfies Prisma.WashingCenterSelect

type PublicCenterRecord = Prisma.WashingCenterGetPayload<{
  select: typeof publicCenterSelect
}>

function centerNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

function timeToDate(time: string): Date {
  const [hoursText, minutesText] = time.split(':')
  const hours = Number(hoursText)
  const minutes = Number(minutesText)
  return new Date(Date.UTC(1970, 0, 1, hours, minutes))
}

function formatTime(value: Date | null): string | null {
  if (value === null) {
    return null
  }

  const hours = value.getUTCHours().toString().padStart(2, '0')
  const minutes = value.getUTCMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

function mapCenter(record: PublicCenterRecord): PublicCenterDetails {
  const services = record.services.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    pricings: service.pricings.map((pricing) => ({
      id: pricing.id,
      vehicleCategory: pricing.vehicleCategory,
      price: pricing.price.toFixed(2),
      durationMinutes: pricing.durationMinutes,
    })),
  }))

  const prices = services.flatMap((service) =>
    service.pricings.map((pricing) => Number(pricing.price)),
  )
  const minimumPrice = prices.length === 0 ? null : Math.min(...prices).toFixed(2)

  return {
    id: record.id,
    name: record.name,
    description: record.description,
    email: record.email,
    phone: record.phone,
    address: record.address,
    city: record.city,
    state: record.state,
    postalCode: record.postalCode,
    timezone: record.timezone,
    latitude: record.latitude?.toString() ?? null,
    longitude: record.longitude?.toString() ?? null,
    operatingHours: record.operatingHours.map((hour) => ({
      dayOfWeek: hour.dayOfWeek,
      openTime: formatTime(hour.openTime),
      closeTime: formatTime(hour.closeTime),
      isClosed: hour.isClosed,
    })),
    activeBayCount: record._count.washBays,
    services,
    minimumPrice,
  }
}

function buildWhere(input: PublicCenterQueryInput): Prisma.WashingCenterWhereInput {
  const where: Prisma.WashingCenterWhereInput = {
    status: 'ACTIVE',
  }

  if (input.search !== undefined) {
    where.name = {
      contains: input.search,
    }
  }

  if (input.city !== undefined) {
    where.city = {
      equals: input.city,
    }
  }

  if (input.location !== undefined) {
    where.OR = [
      { city: { contains: input.location } },
      { state: { contains: input.location } },
      { address: { contains: input.location } },
      { postalCode: { contains: input.location } },
    ]
  }

  const serviceWhere: Prisma.ServiceWhereInput = {
    status: 'ACTIVE',
  }

  if (input.serviceId !== undefined) {
    serviceWhere.id = input.serviceId
  }

  if (input.serviceName !== undefined) {
    serviceWhere.name = {
      equals: input.serviceName,
    }
  }

  if (input.vehicleCategory !== undefined) {
    serviceWhere.pricings = {
      some: {
        vehicleCategory: input.vehicleCategory,
      },
    }
  }

  if (
    input.serviceId !== undefined ||
    input.serviceName !== undefined ||
    input.vehicleCategory !== undefined
  ) {
    where.services = {
      some: serviceWhere,
    }
  }

  if (input.operatingDay !== undefined || input.operatingTime !== undefined) {
    const hourWhere: Prisma.OperatingHoursWhereInput = {
      isClosed: false,
    }

    if (input.operatingDay !== undefined) {
      hourWhere.dayOfWeek = input.operatingDay
    }

    if (input.operatingTime !== undefined) {
      const operatingTime = timeToDate(input.operatingTime)
      hourWhere.openTime = {
        lte: operatingTime,
      }
      hourWhere.closeTime = {
        gte: operatingTime,
      }
    }

    where.operatingHours = {
      some: hourWhere,
    }
  }

  return where
}

function buildServiceSelect(input: PublicCenterQueryInput): Prisma.ServiceSelect {
  const serviceSelect: Prisma.ServiceSelect = {
    id: true,
    name: true,
    description: true,
    pricings: {
      select: {
        id: true,
        vehicleCategory: true,
        price: true,
        durationMinutes: true,
      },
      orderBy: {
        vehicleCategory: 'asc',
      },
      ...(input.vehicleCategory === undefined
        ? {}
        : {
            where: {
              vehicleCategory: input.vehicleCategory,
            },
          }),
    },
  }

  return serviceSelect
}

function comparePublicCenters(
  left: PublicCenterDetails,
  right: PublicCenterDetails,
  sort: PublicCenterQueryInput['sort'],
): number {
  if (sort === 'name_asc') {
    return left.name.localeCompare(right.name)
  }
  if (sort === 'name_desc') {
    return right.name.localeCompare(left.name)
  }

  const leftPrice =
    left.minimumPrice === null ? Number.POSITIVE_INFINITY : Number(left.minimumPrice)
  const rightPrice =
    right.minimumPrice === null ? Number.POSITIVE_INFINITY : Number(right.minimumPrice)

  if (leftPrice === rightPrice) {
    return left.name.localeCompare(right.name)
  }

  if (sort === 'price_asc') {
    return leftPrice - rightPrice
  }
  return rightPrice - leftPrice
}

export async function listPublicCenters(input: PublicCenterQueryInput): Promise<PublicCenterPage> {
  const where = buildWhere(input)
  const serviceSelect = buildServiceSelect(input)
  const select = {
    ...publicCenterSelect,
    services: {
      ...publicCenterSelect.services,
      select: serviceSelect,
    },
  } satisfies Prisma.WashingCenterSelect

  const centersQuery = input.sort.startsWith('name')
    ? prisma.washingCenter.findMany({
        where,
        select,
        orderBy: {
          name: input.sort === 'name_asc' ? 'asc' : 'desc',
        },
        skip: (input.page - 1) * input.limit,
        take: input.limit,
      })
    : prisma.washingCenter.findMany({
        where,
        select,
      })

  const [totalItems, centers] = await Promise.all([
    prisma.washingCenter.count({ where }),
    centersQuery,
  ])

  const mappedCenters = centers.map(mapCenter)
  const sortedCenters = input.sort.startsWith('price')
    ? mappedCenters.sort((left, right) => comparePublicCenters(left, right, input.sort))
    : mappedCenters
  const items = input.sort.startsWith('price')
    ? sortedCenters.slice((input.page - 1) * input.limit, input.page * input.limit)
    : sortedCenters

  return {
    items,
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  }
}

export async function getPublicCenter(centerId: number): Promise<PublicCenterDetails> {
  const center = await prisma.washingCenter.findFirst({
    where: {
      id: centerId,
      status: 'ACTIVE',
    },
    select: publicCenterSelect,
  })

  if (center === null) {
    throw centerNotFound()
  }

  return mapCenter(center)
}
