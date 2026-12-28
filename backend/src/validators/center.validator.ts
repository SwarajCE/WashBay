import { DayOfWeek } from '@prisma/client'
import { z } from 'zod'

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must use 24-hour HH:mm format.')

const operatingHourSchema = z
  .object({
    dayOfWeek: z.enum(DayOfWeek),
    isClosed: z.boolean(),
    openTime: timeSchema.nullable().optional(),
    closeTime: timeSchema.nullable().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.isClosed) {
      if (value.openTime !== null && value.openTime !== undefined) {
        context.addIssue({
          code: 'custom',
          message: 'Closed days cannot have an open time.',
          path: ['openTime'],
        })
      }
      if (value.closeTime !== null && value.closeTime !== undefined) {
        context.addIssue({
          code: 'custom',
          message: 'Closed days cannot have a close time.',
          path: ['closeTime'],
        })
      }
      return
    }

    if (value.openTime === null || value.openTime === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Open days require an open time.',
        path: ['openTime'],
      })
    }
    if (value.closeTime === null || value.closeTime === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Open days require a close time.',
        path: ['closeTime'],
      })
    }

    if (
      value.openTime !== null &&
      value.openTime !== undefined &&
      value.closeTime !== null &&
      value.closeTime !== undefined &&
      timeInMinutes(value.closeTime) <= timeInMinutes(value.openTime)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Close time must be later than open time.',
        path: ['closeTime'],
      })
    }
  })

const operatingHoursSchema = z
  .array(operatingHourSchema)
  .min(1, 'At least one operating-hours day is required.')
  .max(7, 'Operating hours cannot contain more than seven days.')
  .superRefine((hours, context) => {
    const seenDays = new Set<DayOfWeek>()
    let hasOpenDay = false

    for (const [index, hour] of hours.entries()) {
      if (seenDays.has(hour.dayOfWeek)) {
        context.addIssue({
          code: 'custom',
          message: 'A day can only appear once.',
          path: [index, 'dayOfWeek'],
        })
      }
      seenDays.add(hour.dayOfWeek)

      if (!hour.isClosed) {
        hasOpenDay = true
      }
    }

    if (!hasOpenDay) {
      context.addIssue({
        code: 'custom',
        message: 'At least one day must be open.',
        path: [],
      })
    }
  })

const phoneSchema = z
  .string()
  .trim()
  .min(7, 'Phone number is too short.')
  .max(20, 'Phone number is too long.')
  .regex(/^\+?[0-9\s-]+$/, 'Phone number contains invalid characters.')

const centerCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).nullable().optional(),
    email: z.string().trim().toLowerCase().email().max(191),
    phone: phoneSchema.nullable().optional(),
    address: z.string().trim().min(5).max(200),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(20),
    timezone: z.string().trim().min(1).max(100),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    bayCount: z.number().int().min(1).max(100),
    operatingHours: operatingHoursSchema,
  })
  .strict()

const centerUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    email: z.string().trim().toLowerCase().email().max(191).optional(),
    phone: phoneSchema.nullable().optional(),
    address: z.string().trim().min(5).max(200).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    postalCode: z.string().trim().min(3).max(20).optional(),
    timezone: z.string().trim().min(1).max(100).optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required.')

const centerStatusSchema = z
  .object({
    status: z.enum(['ACTIVE', 'SUSPENDED']),
  })
  .strict()

const bayCountSchema = z
  .object({
    bayCount: z.number().int().min(1).max(100),
  })
  .strict()

const centerIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'Center ID must be a positive integer.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'Center ID is too large.')

export type CenterCreateInput = z.infer<typeof centerCreateSchema>
export type CenterUpdateInput = z.infer<typeof centerUpdateSchema>
export type OperatingHoursInput = z.infer<typeof operatingHoursSchema>
export type CenterStatusInput = z.infer<typeof centerStatusSchema>
export type BayCountInput = z.infer<typeof bayCountSchema>

function timeInMinutes(time: string): number {
  const [hoursText, minutesText] = time.split(':')
  const hours = Number(hoursText)
  const minutes = Number(minutesText)
  return hours * 60 + minutes
}

export function validateCenterCreate(input: unknown): CenterCreateInput {
  return centerCreateSchema.parse(input)
}

export function validateCenterUpdate(input: unknown): CenterUpdateInput {
  return centerUpdateSchema.parse(input)
}

export function validateOperatingHours(input: unknown): OperatingHoursInput {
  return operatingHoursSchema.parse(input)
}

export function validateCenterStatus(input: unknown): CenterStatusInput {
  return centerStatusSchema.parse(input)
}

export function validateBayCount(input: unknown): BayCountInput {
  return bayCountSchema.parse(input)
}

export function validateCenterId(input: unknown): number {
  return centerIdSchema.parse(input)
}
