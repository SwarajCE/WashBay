import type { ServiceStatus, VehicleCategory } from '@prisma/client'
import { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'
import type {
  ServiceCreateInput,
  ServicePricingInput,
  ServiceStatusInput,
  ServiceUpdateInput,
} from '../validators/service.validator.js'

export interface ServicePricingDetails {
  id: number
  vehicleCategory: VehicleCategory
  price: string
  durationMinutes: number
  createdAt: Date
  updatedAt: Date
}

export interface ServiceDetails {
  id: number
  washingCenterId: number
  name: string
  description: string | null
  status: ServiceStatus
  createdAt: Date
  updatedAt: Date
  pricings: ServicePricingDetails[]
}

function serviceNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'SERVICE_NOT_FOUND',
    'The requested service was not found.',
  )
}

function serviceConflict(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'SERVICE_ALREADY_EXISTS',
    'A service with this name already exists in the center.',
  )
}

function inactiveService(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'SERVICE_INACTIVE',
    'The selected service is inactive.',
  )
}

function centerNotAvailable(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

function mapService(record: {
  id: number
  washingCenterId: number
  name: string
  description: string | null
  status: ServiceStatus
  createdAt: Date
  updatedAt: Date
  pricings: Array<{
    id: number
    vehicleCategory: VehicleCategory
    price: Prisma.Decimal
    durationMinutes: number
    createdAt: Date
    updatedAt: Date
  }>
}): ServiceDetails {
  return {
    id: record.id,
    washingCenterId: record.washingCenterId,
    name: record.name,
    description: record.description,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    pricings: record.pricings.map((pricing) => ({
      id: pricing.id,
      vehicleCategory: pricing.vehicleCategory,
      price: pricing.price.toFixed(2),
      durationMinutes: pricing.durationMinutes,
      createdAt: pricing.createdAt,
      updatedAt: pricing.updatedAt,
    })),
  }
}

async function findCenterService(centerId: number, serviceId: number) {
  const service = await prisma.service.findFirst({
    where: {
      id: serviceId,
      washingCenterId: centerId,
    },
    include: {
      pricings: {
        orderBy: {
          vehicleCategory: 'asc',
        },
      },
    },
  })

  if (service === null) {
    throw serviceNotFound()
  }

  return service
}

export async function listCenterServices(
  centerId: number,
  activeOnly: boolean,
): Promise<ServiceDetails[]> {
  if (activeOnly) {
    const center = await prisma.washingCenter.findUnique({
      where: { id: centerId },
      select: { status: true },
    })

    if (center === null || center.status !== 'ACTIVE') {
      throw centerNotAvailable()
    }
  }

  const services = await prisma.service.findMany({
    where: {
      washingCenterId: centerId,
      ...(activeOnly ? { status: 'ACTIVE' as const } : {}),
    },
    include: {
      pricings: {
        orderBy: {
          vehicleCategory: 'asc',
        },
      },
    },
    orderBy: {
      id: 'asc',
    },
  })

  return services.map(mapService)
}

export async function createCenterService(
  centerId: number,
  input: ServiceCreateInput,
): Promise<ServiceDetails> {
  try {
    const service = await prisma.service.create({
      data: {
        washingCenterId: centerId,
        name: input.name,
        description: input.description ?? null,
        status: 'ACTIVE',
      },
      include: {
        pricings: true,
      },
    })

    return mapService(service)
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw serviceConflict()
    }
    throw error
  }
}

export async function updateCenterServiceDescription(
  centerId: number,
  serviceId: number,
  input: ServiceUpdateInput,
): Promise<ServiceDetails> {
  await findCenterService(centerId, serviceId)

  const service = await prisma.service.update({
    where: { id: serviceId },
    data: {
      description: input.description,
    },
    include: {
      pricings: true,
    },
  })

  return mapService(service)
}

export async function updateCenterServiceStatus(
  centerId: number,
  serviceId: number,
  input: ServiceStatusInput,
): Promise<ServiceDetails> {
  await findCenterService(centerId, serviceId)

  const service = await prisma.service.update({
    where: { id: serviceId },
    data: {
      status: input.status,
    },
    include: {
      pricings: true,
    },
  })

  return mapService(service)
}

export async function configureCenterServicePricing(
  centerId: number,
  serviceId: number,
  input: ServicePricingInput,
): Promise<ServiceDetails> {
  await findCenterService(centerId, serviceId)

  const service = await prisma.$transaction(async (transaction) => {
    await transaction.servicePricing.deleteMany({
      where: {
        serviceId,
      },
    })

    await transaction.servicePricing.createMany({
      data: input.map((pricing) => ({
        serviceId,
        vehicleCategory: pricing.vehicleCategory,
        price: pricing.price,
        durationMinutes: pricing.durationMinutes,
      })),
    })

    const updatedService = await transaction.service.findUnique({
      where: { id: serviceId },
      include: {
        pricings: {
          orderBy: {
            vehicleCategory: 'asc',
          },
        },
      },
    })

    if (updatedService === null) {
      throw serviceNotFound()
    }

    return updatedService
  })

  return mapService(service)
}

export async function assertServiceActive(
  centerId: number,
  serviceId: number,
  vehicleCategory: VehicleCategory,
): Promise<void> {
  const service = await prisma.service.findFirst({
    where: {
      id: serviceId,
      washingCenterId: centerId,
    },
    select: {
      status: true,
      pricings: {
        where: {
          vehicleCategory,
        },
        select: {
          id: true,
        },
      },
    },
  })

  if (service === null) {
    throw serviceNotFound()
  }

  if (service.status !== 'ACTIVE') {
    throw inactiveService()
  }

  if (service.pricings.length === 0) {
    throw new ApplicationError(
      HttpStatus.UNPROCESSABLE_ENTITY,
      'SERVICE_PRICING_NOT_FOUND',
      'The service does not have pricing for this vehicle category.',
    )
  }
}
