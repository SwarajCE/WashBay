import type { DayOfWeek } from '@prisma/client'

export interface DateParts {
  year: number
  month: number
  day: number
}

export interface TimeParts {
  hour: number
  minute: number
}

const dayOfWeekNames: Record<number, DayOfWeek> = {
  0: 'SUNDAY',
  1: 'MONDAY',
  2: 'TUESDAY',
  3: 'WEDNESDAY',
  4: 'THURSDAY',
  5: 'FRIDAY',
  6: 'SATURDAY',
}

function parseNumber(value: string | undefined): number {
  if (value === undefined) {
    throw new Error('Date/time part is missing.')
  }
  return Number(value)
}

export function parseDateOnly(value: string): DateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (match === null) {
    throw new Error('Date must use YYYY-MM-DD format.')
  }

  const year = parseNumber(match[1])
  const month = parseNumber(match[2])
  const day = parseNumber(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('Date is invalid.')
  }

  return { year, month, day }
}

export function isValidDateOnly(value: string): boolean {
  try {
    parseDateOnly(value)
    return true
  } catch {
    return false
  }
}

export function parseTime(value: string): TimeParts {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (match === null) {
    throw new Error('Time must use 24-hour HH:mm format.')
  }

  return {
    hour: parseNumber(match[1]),
    minute: parseNumber(match[2]),
  }
}

export function dateOnlyToUtc(value: string): Date {
  const parts = parseDateOnly(value)
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
}

export function formatDateOnly(value: Date): string {
  const year = value.getUTCFullYear().toString().padStart(4, '0')
  const month = (value.getUTCMonth() + 1).toString().padStart(2, '0')
  const day = value.getUTCDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatTimeFromDate(value: Date): string {
  const hour = value.getUTCHours().toString().padStart(2, '0')
  const minute = value.getUTCMinutes().toString().padStart(2, '0')
  return `${hour}:${minute}`
}

export function getDayOfWeekForDate(value: string): DayOfWeek {
  const parts = parseDateOnly(value)
  const dayIndex = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
  const dayOfWeek = dayOfWeekNames[dayIndex]

  if (dayOfWeek === undefined) {
    throw new Error('Day of week could not be determined.')
  }

  return dayOfWeek
}

function getTimeZoneParts(
  value: Date,
  timeZone: string,
): {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const parts = formatter.formatToParts(value)
  const values = new Map<string, string>()

  for (const part of parts) {
    if (part.type !== 'literal') {
      values.set(part.type, part.value)
    }
  }

  return {
    year: parseNumber(values.get('year')),
    month: parseNumber(values.get('month')),
    day: parseNumber(values.get('day')),
    hour: parseNumber(values.get('hour')),
    minute: parseNumber(values.get('minute')),
    second: parseNumber(values.get('second')),
  }
}

function getTimeZoneOffset(value: Date, timeZone: string): number {
  const parts = getTimeZoneParts(value, timeZone)
  const representedAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  )
  return representedAsUtc - value.getTime()
}

export function localDateTimeToUtc(date: string, time: string, timeZone: string): Date {
  const dateParts = parseDateOnly(date)
  const timeParts = parseTime(time)
  const targetUtc = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    timeParts.hour,
    timeParts.minute,
  )

  let offset = getTimeZoneOffset(new Date(targetUtc), timeZone)
  let candidate = targetUtc - offset
  offset = getTimeZoneOffset(new Date(candidate), timeZone)
  candidate = targetUtc - offset

  return new Date(candidate)
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date())
    return true
  } catch {
    return false
  }
}
