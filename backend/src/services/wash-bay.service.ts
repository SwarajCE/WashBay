import type { BayStatus } from '@prisma/client'
import { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'
import type { BayCreateInput, BayStatusInput } from '../validators/wash-bay.validator.js'

export interface WashBayDetails {
  id: number
  washingCenterId: number
  name: string
  description: string | null
  status: BayStatus
  availability: 'AVAILABLE' | 'UNAVAILABLE'
  createdAt: Date
  updatedAt: Date
}

function bayNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'WASH_BAY_NOT_FOUND',
    'The requested wash bay was not found.',
  )
}

function bayConflict(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'WASH_BAY_ALREADY_EXISTS',
    'A wash bay with this name already exists in the center.',
  )
}

function bayHasBookingHistory(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'WASH_BAY_HAS_BOOKING_HISTORY',
    'A wash bay with booking history cannot be deleted.',
  )
}

function mapBay(record: {
  id: number
  washingCenterId: number
  name: string
  description: string | null
  status: BayStatus
  createdAt: Date
  updatedAt: Date
}): WashBayDetails {
  return {
    id: record.id,
    washingCenterId: record.washingCenterId,
    name: record.name,
    description: record.description,
    status: record.status,
    availability: record.status === 'ACTIVE' ? 'AVAILABLE' : 'UNAVAILABLE',
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

async function nextBayName(centerId: number): Promise<string> {
  const bays = await prisma.washBay.findMany({
    where: { washingCenterId: centerId },
    select: { name: true },
  })

  const usedNames = new Set(bays.map((bay) => bay.name))
  let bayNumber = 1

  while (usedNames.has(`Bay ${bayNumber}`)) {
    bayNumber += 1
  }

  return `Bay ${bayNumber}`
}

async function findCenterBay(centerId: number, bayId: number) {
  const bay = await prisma.washBay.findFirst({
    where: {
      id: bayId,
      washingCenterId: centerId,
    },
  })

  if (bay === null) {
    throw bayNotFound()
  }

  return bay
}

export async function listCenterBays(centerId: number): Promise<WashBayDetails[]> {
  const bays = await prisma.washBay.findMany({
    where: { washingCenterId: centerId },
    orderBy: { id: 'asc' },
  })

  return bays.map(mapBay)
}

export async function createCenterBay(
  centerId: number,
  input: BayCreateInput,
): Promise<WashBayDetails> {
  const name = input.name ?? (await nextBayName(centerId))

  try {
    const bay = await prisma.washBay.create({
      data: {
        washingCenterId: centerId,
        name,
        description: input.description ?? null,
        status: 'ACTIVE',
      },
    })

    return mapBay(bay)
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw bayConflict()
    }
    throw error
  }
}

export async function updateCenterBayStatus(
  centerId: number,
  bayId: number,
  input: BayStatusInput,
): Promise<WashBayDetails> {
  await findCenterBay(centerId, bayId)

  const bay = await prisma.washBay.update({
    where: { id: bayId },
    data: {
      status: input.status,
    },
  })

  return mapBay(bay)
}

export async function assertBayAvailableForBooking(centerId: number, bayId: number): Promise<void> {
  const bay = await findCenterBay(centerId, bayId)

  if (bay.status !== 'ACTIVE') {
    throw new ApplicationError(
      HttpStatus.CONFLICT,
      'WASH_BAY_UNAVAILABLE',
      'The selected wash bay is not available for booking.',
    )
  }
}

export async function deleteCenterBay(centerId: number, bayId: number): Promise<void> {
  await findCenterBay(centerId, bayId)

  const bookingCount = await prisma.booking.count({
    where: { washBayId: bayId },
  })

  if (bookingCount > 0) {
    throw bayHasBookingHistory()
  }

  try {
    await prisma.washBay.delete({
      where: { id: bayId },
    })
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      throw bayHasBookingHistory()
    }
    throw error
  }
}
