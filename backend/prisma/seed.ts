import 'dotenv/config'

import { BookingStatus, DayOfWeek, PrismaClient, Role, VehicleCategory } from '@prisma/client'
import bcrypt from 'bcrypt'
import { z } from 'zod'

const prisma = new PrismaClient()

const seedEnvironmentSchema = z.object({
  SEED_PASSWORD: z.string().min(12),
})

const seedEnvironment = seedEnvironmentSchema.parse(process.env)
const developmentPassword = seedEnvironment.SEED_PASSWORD
const passwordHashRounds = 12

const centerDefinitions = [
  {
    ownerEmail: 'owner.pune@washbay.dev',
    name: 'Pune Spark Wash',
    description: 'A full-service neighborhood wash center in Pune.',
    address: '27 Fictional Road',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    phone: '+91-20-5550-1010',
    email: 'contact.pune@washbay.dev',
    timezone: 'Asia/Kolkata',
    latitude: '18.5204000',
    longitude: '73.8567000',
  },
  {
    ownerEmail: 'owner.dubai@washbay.dev',
    name: 'Dubai Shine Bay',
    description: 'A modern wash center serving Dubai Marina.',
    address: '14 Example Boulevard',
    city: 'Dubai',
    state: 'Dubai',
    postalCode: '00000',
    phone: '+971-4-555-2020',
    email: 'contact.dubai@washbay.dev',
    timezone: 'Asia/Dubai',
    latitude: '25.2048000',
    longitude: '55.2708000',
  },
  {
    ownerEmail: 'owner.singapore@washbay.dev',
    name: 'Singapore Clean Garage',
    description: 'A compact urban wash center in central Singapore.',
    address: '8 Sample Avenue',
    city: 'Singapore',
    state: 'Singapore',
    postalCode: '018956',
    phone: '+65-6555-3030',
    email: 'contact.singapore@washbay.dev',
    timezone: 'Asia/Singapore',
    latitude: '1.3521000',
    longitude: '103.8198000',
  },
] as const

const operatingHourDefinitions = {
  'Pune Spark Wash': [
    { dayOfWeek: DayOfWeek.MONDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.TUESDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.WEDNESDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.THURSDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.FRIDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.SATURDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.SUNDAY, openHour: 9, closeHour: 18 },
  ],
  'Dubai Shine Bay': [
    { dayOfWeek: DayOfWeek.MONDAY, openHour: 8, closeHour: 22 },
    { dayOfWeek: DayOfWeek.TUESDAY, openHour: 8, closeHour: 22 },
    { dayOfWeek: DayOfWeek.WEDNESDAY, openHour: 8, closeHour: 22 },
    { dayOfWeek: DayOfWeek.THURSDAY, openHour: 8, closeHour: 22 },
    { dayOfWeek: DayOfWeek.FRIDAY, openHour: 8, closeHour: 22 },
    { dayOfWeek: DayOfWeek.SATURDAY, openHour: 8, closeHour: 22 },
    { dayOfWeek: DayOfWeek.SUNDAY, openHour: 10, closeHour: 20 },
  ],
  'Singapore Clean Garage': [
    { dayOfWeek: DayOfWeek.MONDAY, openHour: 7, openMinute: 30, closeHour: 21, closeMinute: 30 },
    { dayOfWeek: DayOfWeek.TUESDAY, openHour: 7, openMinute: 30, closeHour: 21, closeMinute: 30 },
    {
      dayOfWeek: DayOfWeek.WEDNESDAY,
      openHour: 7,
      openMinute: 30,
      closeHour: 21,
      closeMinute: 30,
    },
    {
      dayOfWeek: DayOfWeek.THURSDAY,
      openHour: 7,
      openMinute: 30,
      closeHour: 21,
      closeMinute: 30,
    },
    { dayOfWeek: DayOfWeek.FRIDAY, openHour: 7, openMinute: 30, closeHour: 21, closeMinute: 30 },
    { dayOfWeek: DayOfWeek.SATURDAY, openHour: 8, closeHour: 20 },
    { dayOfWeek: DayOfWeek.SUNDAY, openHour: 9, closeHour: 18 },
  ],
} as const

const bayDefinitions = {
  'Pune Spark Wash': ['Bay 1', 'Bay 2', 'Bay 3'],
  'Dubai Shine Bay': ['Bay A', 'Bay B', 'Bay C'],
  'Singapore Clean Garage': ['Bay 01', 'Bay 02', 'Bay 03'],
} as const

const serviceDefinitions = {
  'Pune Spark Wash': [
    {
      name: 'Express Wash',
      description: 'Fast exterior wash for a regular daily clean.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '249.00', durationMinutes: 20 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '349.00', durationMinutes: 25 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '499.00', durationMinutes: 30 },
      ],
    },
    {
      name: 'Premium Wash',
      description: 'Exterior wash, tire care, and interior vacuum.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '399.00', durationMinutes: 35 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '549.00', durationMinutes: 45 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '799.00', durationMinutes: 60 },
      ],
    },
    {
      name: 'Interior Detail',
      description: 'Deep interior cleaning and dashboard care.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '299.00', durationMinutes: 30 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '449.00', durationMinutes: 40 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '899.00', durationMinutes: 75 },
      ],
    },
  ],
  'Dubai Shine Bay': [
    {
      name: 'Quick Wash',
      description: 'A fast exterior wash for busy schedules.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '25.00', durationMinutes: 20 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '35.00', durationMinutes: 25 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '45.00', durationMinutes: 30 },
      ],
    },
    {
      name: 'Premium Wash',
      description: 'Exterior wash, tire shine, and interior vacuum.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '45.00', durationMinutes: 35 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '65.00', durationMinutes: 45 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '85.00', durationMinutes: 60 },
      ],
    },
    {
      name: 'Ceramic Care',
      description: 'Premium wash with a ceramic protective finish.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '90.00', durationMinutes: 60 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '120.00', durationMinutes: 75 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '180.00', durationMinutes: 90 },
      ],
    },
  ],
  'Singapore Clean Garage': [
    {
      name: 'Essential Wash',
      description: 'A practical exterior wash for everyday vehicles.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '15.00', durationMinutes: 20 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '22.00', durationMinutes: 25 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '28.00', durationMinutes: 30 },
      ],
    },
    {
      name: 'Full Wash',
      description: 'Exterior wash, tire care, and cabin cleaning.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '30.00', durationMinutes: 35 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '42.00', durationMinutes: 45 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '55.00', durationMinutes: 60 },
      ],
    },
    {
      name: 'Interior Refresh',
      description: 'Interior vacuum and dashboard refresh.',
      pricing: [
        { vehicleCategory: VehicleCategory.TWO_WHEELER, price: '35.00', durationMinutes: 30 },
        { vehicleCategory: VehicleCategory.THREE_WHEELER, price: '50.00', durationMinutes: 40 },
        { vehicleCategory: VehicleCategory.FOUR_WHEELER, price: '70.00', durationMinutes: 75 },
      ],
    },
  ],
} as const

function toDatabaseTime(hour: number, minute = 0): Date {
  return new Date(Date.UTC(1970, 0, 1, hour, minute))
}

function utcDateAtOffset(dayOffset: number, hour: number, minute = 0): Date {
  const now = new Date()
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset, hour, minute),
  )
}

function dateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

async function seedUsers(passwordHash: string): Promise<Record<string, number>> {
  const userDefinitions = [
    {
      email: 'admin@washbay.dev',
      name: 'WashBay Administrator',
      phone: '+1-555-0100',
      role: Role.ADMIN,
    },
    {
      email: 'owner.pune@washbay.dev',
      name: 'Pune Center Owner',
      phone: '+91-5550-0101',
      role: Role.CENTER_OWNER,
    },
    {
      email: 'owner.dubai@washbay.dev',
      name: 'Dubai Center Owner',
      phone: '+971-555-0102',
      role: Role.CENTER_OWNER,
    },
    {
      email: 'owner.singapore@washbay.dev',
      name: 'Singapore Center Owner',
      phone: '+65-5550-0103',
      role: Role.CENTER_OWNER,
    },
    {
      email: 'customer.one@washbay.dev',
      name: 'Aarav Example',
      phone: '+91-5550-0201',
      role: Role.CUSTOMER,
    },
    {
      email: 'customer.two@washbay.dev',
      name: 'Fatima Example',
      phone: '+971-555-0202',
      role: Role.CUSTOMER,
    },
    {
      email: 'customer.three@washbay.dev',
      name: 'Wei Example',
      phone: '+65-5550-0203',
      role: Role.CUSTOMER,
    },
  ] as const

  const ids: Record<string, number> = {}

  for (const definition of userDefinitions) {
    const user = await prisma.user.upsert({
      where: { email: definition.email },
      create: {
        email: definition.email,
        passwordHash,
        name: definition.name,
        phone: definition.phone,
        role: definition.role,
        isActive: true,
      },
      update: {
        passwordHash,
        name: definition.name,
        phone: definition.phone,
        role: definition.role,
        isActive: true,
      },
    })
    ids[definition.email] = user.id
  }

  return ids
}

async function seedCenters(userIds: Record<string, number>): Promise<Record<string, number>> {
  const ids: Record<string, number> = {}

  for (const definition of centerDefinitions) {
    const ownerId = userIds[definition.ownerEmail]
    if (ownerId === undefined) {
      throw new Error(`Missing owner account for ${definition.ownerEmail}`)
    }

    const center = await prisma.washingCenter.upsert({
      where: {
        ownerId_name: {
          ownerId,
          name: definition.name,
        },
      },
      create: {
        ownerId,
        name: definition.name,
        description: definition.description,
        address: definition.address,
        city: definition.city,
        state: definition.state,
        postalCode: definition.postalCode,
        phone: definition.phone,
        email: definition.email,
        timezone: definition.timezone,
        latitude: definition.latitude,
        longitude: definition.longitude,
        status: 'ACTIVE',
      },
      update: {
        description: definition.description,
        address: definition.address,
        city: definition.city,
        state: definition.state,
        postalCode: definition.postalCode,
        phone: definition.phone,
        email: definition.email,
        timezone: definition.timezone,
        latitude: definition.latitude,
        longitude: definition.longitude,
        status: 'ACTIVE',
      },
    })
    ids[definition.name] = center.id
  }

  return ids
}

async function seedOperatingHours(centerIds: Record<string, number>): Promise<void> {
  for (const [centerName, hours] of Object.entries(operatingHourDefinitions)) {
    const washingCenterId = centerIds[centerName]
    if (washingCenterId === undefined) {
      throw new Error(`Missing center for operating hours: ${centerName}`)
    }

    for (const hour of hours) {
      const openMinute = 'openMinute' in hour ? hour.openMinute : 0
      const closeMinute = 'closeMinute' in hour ? hour.closeMinute : 0

      await prisma.operatingHours.upsert({
        where: {
          washingCenterId_dayOfWeek: {
            washingCenterId,
            dayOfWeek: hour.dayOfWeek,
          },
        },
        create: {
          washingCenterId,
          dayOfWeek: hour.dayOfWeek,
          openTime: toDatabaseTime(hour.openHour, openMinute),
          closeTime: toDatabaseTime(hour.closeHour, closeMinute),
          isClosed: false,
        },
        update: {
          openTime: toDatabaseTime(hour.openHour, openMinute),
          closeTime: toDatabaseTime(hour.closeHour, closeMinute),
          isClosed: false,
        },
      })
    }
  }
}

async function seedBays(centerIds: Record<string, number>): Promise<Record<string, number>> {
  const ids: Record<string, number> = {}

  for (const [centerName, bayNames] of Object.entries(bayDefinitions)) {
    const washingCenterId = centerIds[centerName]
    if (washingCenterId === undefined) {
      throw new Error(`Missing center for bays: ${centerName}`)
    }

    for (const bayName of bayNames) {
      const bay = await prisma.washBay.upsert({
        where: {
          washingCenterId_name: {
            washingCenterId,
            name: bayName,
          },
        },
        create: {
          washingCenterId,
          name: bayName,
          description: `Development sample bay at ${centerName}.`,
          status: 'ACTIVE',
        },
        update: {
          description: `Development sample bay at ${centerName}.`,
          status: 'ACTIVE',
        },
      })
      ids[`${centerName}:${bayName}`] = bay.id
    }
  }

  return ids
}

async function seedServices(
  centerIds: Record<string, number>,
): Promise<Record<string, { serviceId: number; pricingIds: Record<string, number> }>> {
  const ids: Record<string, { serviceId: number; pricingIds: Record<string, number> }> = {}

  for (const [centerName, services] of Object.entries(serviceDefinitions)) {
    const washingCenterId = centerIds[centerName]
    if (washingCenterId === undefined) {
      throw new Error(`Missing center for services: ${centerName}`)
    }

    for (const definition of services) {
      const service = await prisma.service.upsert({
        where: {
          washingCenterId_name: {
            washingCenterId,
            name: definition.name,
          },
        },
        create: {
          washingCenterId,
          name: definition.name,
          description: definition.description,
          status: 'ACTIVE',
        },
        update: {
          description: definition.description,
          status: 'ACTIVE',
        },
      })

      const pricingIds: Record<string, number> = {}
      for (const pricing of definition.pricing) {
        const servicePricing = await prisma.servicePricing.upsert({
          where: {
            serviceId_vehicleCategory: {
              serviceId: service.id,
              vehicleCategory: pricing.vehicleCategory,
            },
          },
          create: {
            serviceId: service.id,
            vehicleCategory: pricing.vehicleCategory,
            price: pricing.price,
            durationMinutes: pricing.durationMinutes,
          },
          update: {
            price: pricing.price,
            durationMinutes: pricing.durationMinutes,
          },
        })
        pricingIds[pricing.vehicleCategory] = servicePricing.id
      }

      ids[`${centerName}:${definition.name}`] = {
        serviceId: service.id,
        pricingIds,
      }
    }
  }

  return ids
}

async function seedBooking(
  definition: {
    customerId: number
    washingCenterId: number
    washBayId: number
    serviceId: number
    servicePricingId: number
    startTime: Date
    vehicleCategory: VehicleCategory
    vehicleRegistrationNumber: string
    serviceName: string
    price: string
    durationMinutes: number
    status: BookingStatus
  },
  changedById: number,
): Promise<number> {
  const bookingDate = dateOnly(definition.startTime)
  const endTime = new Date(definition.startTime.getTime() + definition.durationMinutes * 60 * 1000)

  const existing = await prisma.booking.findFirst({
    where: {
      customerId: definition.customerId,
      washingCenterId: definition.washingCenterId,
      washBayId: definition.washBayId,
      bookingDate,
      startTime: definition.startTime,
    },
  })

  const booking = existing
    ? await prisma.booking.update({
        where: { id: existing.id },
        data: {
          serviceId: definition.serviceId,
          servicePricingId: definition.servicePricingId,
          endTime,
          vehicleCategory: definition.vehicleCategory,
          vehicleRegistrationNumber: definition.vehicleRegistrationNumber,
          serviceName: definition.serviceName,
          price: definition.price,
          durationMinutes: definition.durationMinutes,
          status: definition.status,
          cancellationReason:
            definition.status === BookingStatus.CANCELLED ? 'Development seed cancellation' : null,
          cancelledAt:
            definition.status === BookingStatus.CANCELLED
              ? new Date(definition.startTime.getTime() - 60 * 60 * 1000)
              : null,
        },
      })
    : await prisma.booking.create({
        data: {
          customerId: definition.customerId,
          washingCenterId: definition.washingCenterId,
          washBayId: definition.washBayId,
          serviceId: definition.serviceId,
          servicePricingId: definition.servicePricingId,
          bookingDate,
          startTime: definition.startTime,
          endTime,
          vehicleCategory: definition.vehicleCategory,
          vehicleRegistrationNumber: definition.vehicleRegistrationNumber,
          serviceName: definition.serviceName,
          price: definition.price,
          durationMinutes: definition.durationMinutes,
          status: definition.status,
          cancellationReason:
            definition.status === BookingStatus.CANCELLED ? 'Development seed cancellation' : null,
          cancelledAt:
            definition.status === BookingStatus.CANCELLED
              ? new Date(definition.startTime.getTime() - 60 * 60 * 1000)
              : null,
        },
      })

  await seedStatusHistory(booking.id, changedById, definition.status)
  return booking.id
}

async function seedStatusHistory(
  bookingId: number,
  changedById: number,
  status: BookingStatus,
): Promise<void> {
  const initialHistory = await prisma.bookingStatusHistory.findFirst({
    where: {
      bookingId,
      fromStatus: null,
      toStatus: BookingStatus.CONFIRMED,
    },
  })

  if (initialHistory === null) {
    await prisma.bookingStatusHistory.create({
      data: {
        bookingId,
        changedById,
        fromStatus: null,
        toStatus: BookingStatus.CONFIRMED,
        reason: 'Development seed booking creation',
      },
    })
  }

  if (status !== BookingStatus.CONFIRMED) {
    const transitionHistory = await prisma.bookingStatusHistory.findFirst({
      where: {
        bookingId,
        fromStatus: BookingStatus.CONFIRMED,
        toStatus: status,
      },
    })

    if (transitionHistory === null) {
      await prisma.bookingStatusHistory.create({
        data: {
          bookingId,
          changedById,
          fromStatus: BookingStatus.CONFIRMED,
          toStatus: status,
          reason: 'Development seed status transition',
        },
      })
    }
  }
}

async function seedBookings(
  userIds: Record<string, number>,
  centerIds: Record<string, number>,
  bayIds: Record<string, number>,
  serviceIds: Record<string, { serviceId: number; pricingIds: Record<string, number> }>,
): Promise<number[]> {
  const bookingIds: number[] = []

  const bookingDefinitions = [
    {
      customerEmail: 'customer.one@washbay.dev',
      centerName: 'Pune Spark Wash',
      bayName: 'Bay 1',
      serviceName: 'Express Wash',
      vehicleCategory: VehicleCategory.TWO_WHEELER,
      vehicleRegistrationNumber: 'MH-DEV-1001',
      dayOffset: 1,
      hour: 10,
      status: BookingStatus.CONFIRMED,
    },
    {
      customerEmail: 'customer.two@washbay.dev',
      centerName: 'Pune Spark Wash',
      bayName: 'Bay 2',
      serviceName: 'Premium Wash',
      vehicleCategory: VehicleCategory.FOUR_WHEELER,
      vehicleRegistrationNumber: 'MH-DEV-2002',
      dayOffset: -2,
      hour: 14,
      status: BookingStatus.COMPLETED,
    },
    {
      customerEmail: 'customer.three@washbay.dev',
      centerName: 'Dubai Shine Bay',
      bayName: 'Bay A',
      serviceName: 'Quick Wash',
      vehicleCategory: VehicleCategory.THREE_WHEELER,
      vehicleRegistrationNumber: 'DXB-DEV-3003',
      dayOffset: 2,
      hour: 11,
      status: BookingStatus.CONFIRMED,
    },
    {
      customerEmail: 'customer.one@washbay.dev',
      centerName: 'Dubai Shine Bay',
      bayName: 'Bay B',
      serviceName: 'Premium Wash',
      vehicleCategory: VehicleCategory.FOUR_WHEELER,
      vehicleRegistrationNumber: 'DXB-DEV-4004',
      dayOffset: -3,
      hour: 16,
      status: BookingStatus.CANCELLED,
    },
    {
      customerEmail: 'customer.two@washbay.dev',
      centerName: 'Singapore Clean Garage',
      bayName: 'Bay 01',
      serviceName: 'Essential Wash',
      vehicleCategory: VehicleCategory.TWO_WHEELER,
      vehicleRegistrationNumber: 'SG-DEV-5005',
      dayOffset: 3,
      hour: 9,
      status: BookingStatus.CONFIRMED,
    },
    {
      customerEmail: 'customer.three@washbay.dev',
      centerName: 'Singapore Clean Garage',
      bayName: 'Bay 02',
      serviceName: 'Full Wash',
      vehicleCategory: VehicleCategory.FOUR_WHEELER,
      vehicleRegistrationNumber: 'SG-DEV-6006',
      dayOffset: -1,
      hour: 15,
      status: BookingStatus.COMPLETED,
    },
  ] as const

  for (const definition of bookingDefinitions) {
    const customerId = userIds[definition.customerEmail]
    const washingCenterId = centerIds[definition.centerName]
    const washBayId = bayIds[`${definition.centerName}:${definition.bayName}`]
    const service = serviceIds[`${definition.centerName}:${definition.serviceName}`]

    if (
      customerId === undefined ||
      washingCenterId === undefined ||
      washBayId === undefined ||
      service === undefined
    ) {
      throw new Error(`Missing related seed data for ${definition.vehicleRegistrationNumber}`)
    }

    const servicePricingId = service.pricingIds[definition.vehicleCategory]
    if (servicePricingId === undefined) {
      throw new Error(`Missing pricing for ${definition.centerName}:${definition.serviceName}`)
    }

    const pricing = await prisma.servicePricing.findUniqueOrThrow({
      where: { id: servicePricingId },
    })

    const bookingId = await seedBooking(
      {
        customerId,
        washingCenterId,
        washBayId,
        serviceId: service.serviceId,
        servicePricingId,
        startTime: utcDateAtOffset(definition.dayOffset, definition.hour),
        vehicleCategory: definition.vehicleCategory,
        vehicleRegistrationNumber: definition.vehicleRegistrationNumber,
        serviceName: definition.serviceName,
        price: pricing.price.toFixed(2),
        durationMinutes: pricing.durationMinutes,
        status: definition.status,
      },
      customerId,
    )
    bookingIds.push(bookingId)
  }

  return bookingIds
}

async function seedReview(
  bookingIds: number[],
  userIds: Record<string, number>,
  centerIds: Record<string, number>,
): Promise<void> {
  const completedBookingId = bookingIds[1]
  if (completedBookingId === undefined) {
    throw new Error('Missing completed seed booking for review')
  }

  const customerId = userIds['customer.two@washbay.dev']
  const washingCenterId = centerIds['Pune Spark Wash']
  if (customerId === undefined || washingCenterId === undefined) {
    throw new Error('Missing review seed relationships')
  }

  await prisma.review.upsert({
    where: { bookingId: completedBookingId },
    create: {
      customerId,
      washingCenterId,
      bookingId: completedBookingId,
      rating: 5,
      comment: 'Development sample review: friendly staff and a thorough wash.',
    },
    update: {
      customerId,
      washingCenterId,
      rating: 5,
      comment: 'Development sample review: friendly staff and a thorough wash.',
    },
  })
}

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(developmentPassword, passwordHashRounds)
  const userIds = await seedUsers(passwordHash)
  const centerIds = await seedCenters(userIds)

  await seedOperatingHours(centerIds)
  const bayIds = await seedBays(centerIds)
  const serviceIds = await seedServices(centerIds)
  const bookingIds = await seedBookings(userIds, centerIds, bayIds, serviceIds)
  await seedReview(bookingIds, userIds, centerIds)

  console.log('WashBay development seed completed.')
}

main()
  .catch((error: unknown) => {
    console.error('WashBay development seed failed.')
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
