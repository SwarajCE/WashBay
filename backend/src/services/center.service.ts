import type { BayStatus, CenterStatus, DayOfWeek } from '@prisma/client'
import { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'
import type {
  BayCountInput,
  CenterCreateInput,
  CenterStatusInput,
  CenterUpdateInput,
  OperatingHoursInput,
} from '../validators/center.validator.js'

const centerDetailsSelect = {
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
  status: true,
  createdAt: true,
  updatedAt: true,
  operatingHours: {
    select: {
      id: true,
      dayOfWeek: true,
      openTime: true,
      closeTime: true,
      isClosed: true,
    },
    orderBy: {
      dayOfWeek: 'asc',
    },
  },
  washBays: {
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      id: 'asc',
    },
  },
} satisfies Prisma.WashingCenterSelect

type CenterDetailsRecord = Prisma.WashingCenterGetPayload<{
  select: typeof centerDetailsSelect
}>

export interface CenterOperatingHoursDetails {
  id: number
  dayOfWeek: DayOfWeek
  openTime: string | null
  closeTime: string | null
  isClosed: boolean
}

export interface CenterWashBayDetails {
  id: number
  name: string
  description: string | null
  status: BayStatus
  createdAt: Date
  updatedAt: Date
}

export interface CenterDetails {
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
  status: CenterStatus
  createdAt: Date
  updatedAt: Date
  operatingHours: CenterOperatingHoursDetails[]
  washBays: CenterWashBayDetails[]
}

function centerNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

function centerConflict(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'CENTER_ALREADY_EXISTS',
    'A center with this name already exists for this owner.',
  )
}

function formatTime(value: Date | null): string | null {
  if (value === null) {
    return null
  }

  const hours = value.getUTCHours().toString().padStart(2, '0')
  const minutes = value.getUTCMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

function timeToDate(time: string): Date {
  const [hoursText, minutesText] = time.split(':')
  const hours = Number(hoursText)
  const minutes = Number(minutesText)
  return new Date(Date.UTC(1970, 0, 1, hours, minutes))
}

function mapCenterDetails(record: CenterDetailsRecord): CenterDetails {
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
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    operatingHours: record.operatingHours.map((hour) => ({
      id: hour.id,
      dayOfWeek: hour.dayOfWeek,
      openTime: formatTime(hour.openTime),
      closeTime: formatTime(hour.closeTime),
      isClosed: hour.isClosed,
    })),
    washBays: record.washBays.map((bay) => ({
      id: bay.id,
      name: bay.name,
      description: bay.description,
      status: bay.status,
      createdAt: bay.createdAt,
      updatedAt: bay.updatedAt,
    })),
  }
}

async function findOwnCenter(ownerId: number, centerId: number): Promise<CenterDetailsRecord> {
  const center = await prisma.washingCenter.findFirst({
    where: {
      id: centerId,
      ownerId,
    },
    select: centerDetailsSelect,
  })

  if (center === null) {
    throw centerNotFound()
  }

  return center
}

function operatingHoursData(
  centerId: number,
  operatingHours: OperatingHoursInput,
): Prisma.OperatingHoursCreateManyInput[] {
  return operatingHours.map((hour) => ({
    washingCenterId: centerId,
    dayOfWeek: hour.dayOfWeek,
    openTime:
      hour.isClosed || hour.openTime === null || hour.openTime === undefined
        ? null
        : timeToDate(hour.openTime),
    closeTime:
      hour.isClosed || hour.closeTime === null || hour.closeTime === undefined
        ? null
        : timeToDate(hour.closeTime),
    isClosed: hour.isClosed,
  }))
}

function generateBayName(usedNames: Set<string>, index: number): string {
  let bayNumber = index + 1
  let name = `Bay ${bayNumber}`

  while (usedNames.has(name)) {
    bayNumber += 1
    name = `Bay ${bayNumber}`
  }

  usedNames.add(name)
  return name
}

export async function createCenter(
  ownerId: number,
  input: CenterCreateInput,
): Promise<CenterDetails> {
  try {
    const center = await prisma.$transaction(async (transaction) => {
      const createdCenter = await transaction.washingCenter.create({
        data: {
          ownerId,
          name: input.name,
          description: input.description ?? null,
          email: input.email,
          phone: input.phone ?? null,
          address: input.address,
          city: input.city,
          state: input.state,
          postalCode: input.postalCode,
          timezone: input.timezone,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          status: 'PENDING',
        },
        select: {
          id: true,
        },
      })

      await transaction.operatingHours.createMany({
        data: operatingHoursData(createdCenter.id, input.operatingHours),
      })

      await transaction.washBay.createMany({
        data: Array.from({ length: input.bayCount }, (_, index) => ({
          washingCenterId: createdCenter.id,
          name: `Bay ${index + 1}`,
          status: 'ACTIVE',
        })),
      })

      const centerDetails = await transaction.washingCenter.findUnique({
        where: { id: createdCenter.id },
        select: centerDetailsSelect,
      })

      if (centerDetails === null) {
        throw centerNotFound()
      }

      return centerDetails
    })

    return mapCenterDetails(center)
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw centerConflict()
    }
    throw error
  }
}

export async function getOwnCenters(ownerId: number): Promise<CenterDetails[]> {
  const centers = await prisma.washingCenter.findMany({
    where: { ownerId },
    select: centerDetailsSelect,
    orderBy: {
      createdAt: 'desc',
    },
  })

  return centers.map(mapCenterDetails)
}

export async function getOwnCenter(ownerId: number, centerId: number): Promise<CenterDetails> {
  const center = await findOwnCenter(ownerId, centerId)
  return mapCenterDetails(center)
}

export async function updateCenter(
  ownerId: number,
  centerId: number,
  input: CenterUpdateInput,
): Promise<CenterDetails> {
  await findOwnCenter(ownerId, centerId)

  const data: Prisma.WashingCenterUpdateInput = {}

  if (input.name !== undefined) data.name = input.name
  if (input.description !== undefined) data.description = input.description
  if (input.email !== undefined) data.email = input.email
  if (input.phone !== undefined) data.phone = input.phone
  if (input.address !== undefined) data.address = input.address
  if (input.city !== undefined) data.city = input.city
  if (input.state !== undefined) data.state = input.state
  if (input.postalCode !== undefined) data.postalCode = input.postalCode
  if (input.timezone !== undefined) data.timezone = input.timezone
  if (input.latitude !== undefined) data.latitude = input.latitude
  if (input.longitude !== undefined) data.longitude = input.longitude

  try {
    await prisma.washingCenter.update({
      where: { id: centerId },
      data,
    })
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw centerConflict()
    }
    throw error
  }

  return getOwnCenter(ownerId, centerId)
}

export async function configureOperatingHours(
  ownerId: number,
  centerId: number,
  input: OperatingHoursInput,
): Promise<CenterDetails> {
  await findOwnCenter(ownerId, centerId)

  const center = await prisma.$transaction(async (transaction) => {
    await transaction.operatingHours.deleteMany({
      where: { washingCenterId: centerId },
    })
    await transaction.operatingHours.createMany({
      data: operatingHoursData(centerId, input),
    })

    const centerDetails = await transaction.washingCenter.findUnique({
      where: { id: centerId },
      select: centerDetailsSelect,
    })

    if (centerDetails === null) {
      throw centerNotFound()
    }

    return centerDetails
  })

  return mapCenterDetails(center)
}

export async function setBayCount(
  ownerId: number,
  centerId: number,
  input: BayCountInput,
): Promise<CenterDetails> {
  await findOwnCenter(ownerId, centerId)

  const center = await prisma.$transaction(async (transaction) => {
    const existingBays = await transaction.washBay.findMany({
      where: { washingCenterId: centerId },
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        id: 'asc',
      },
    })

    const keptBays = existingBays.slice(0, input.bayCount)
    const excessBays = existingBays.slice(input.bayCount)

    for (const bay of keptBays) {
      await transaction.washBay.update({
        where: { id: bay.id },
        data: { status: 'ACTIVE' },
      })
    }

    for (const bay of excessBays) {
      await transaction.washBay.update({
        where: { id: bay.id },
        data: { status: 'INACTIVE' },
      })
    }

    const usedNames = new Set(existingBays.map((bay) => bay.name))
    const missingCount = input.bayCount - existingBays.length

    if (missingCount > 0) {
      await transaction.washBay.createMany({
        data: Array.from({ length: missingCount }, (_, index) => ({
          washingCenterId: centerId,
          name: generateBayName(usedNames, existingBays.length + index),
          status: 'ACTIVE',
        })),
      })
    }

    const centerDetails = await transaction.washingCenter.findUnique({
      where: { id: centerId },
      select: centerDetailsSelect,
    })

    if (centerDetails === null) {
      throw centerNotFound()
    }

    return centerDetails
  })

  return mapCenterDetails(center)
}

export async function updateCenterStatus(
  ownerId: number,
  centerId: number,
  input: CenterStatusInput,
): Promise<CenterDetails> {
  await findOwnCenter(ownerId, centerId)

  await prisma.washingCenter.update({
    where: { id: centerId },
    data: {
      status: input.status,
    },
  })

  return getOwnCenter(ownerId, centerId)
}
