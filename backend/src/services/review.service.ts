import { Prisma } from '@prisma/client'

import { prisma } from '../config/database.js'
import { ApplicationError } from '../utils/application-error.js'
import { HttpStatus } from '../utils/http-status.js'
import type { PublicReviewQueryInput, ReviewCreateInput } from '../validators/review.validator.js'

export interface ReviewDetails {
  id: number
  bookingId: number
  washingCenterId: number
  rating: number
  feedback: string | null
  createdAt: Date
  updatedAt: Date
}

export interface PublicReviewDetails {
  id: number
  rating: number
  feedback: string | null
  createdAt: Date
  customerName: string
}

export interface PublicReviewPage {
  averageRating: number | null
  reviewCount: number
  items: PublicReviewDetails[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

function bookingNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'BOOKING_NOT_FOUND',
    'The requested booking was not found.',
  )
}

function reviewNotEligible(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'REVIEW_NOT_ELIGIBLE',
    'Only completed bookings can be reviewed.',
  )
}

function reviewAlreadyExists(): ApplicationError {
  return new ApplicationError(
    HttpStatus.CONFLICT,
    'REVIEW_ALREADY_EXISTS',
    'This booking has already been reviewed.',
  )
}

function centerNotFound(): ApplicationError {
  return new ApplicationError(
    HttpStatus.NOT_FOUND,
    'CENTER_NOT_FOUND',
    'The requested washing center was not found.',
  )
}

export async function createBookingReview(
  customerId: number,
  bookingId: number,
  input: ReviewCreateInput,
): Promise<ReviewDetails> {
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      customerId,
    },
    select: {
      id: true,
      washingCenterId: true,
      status: true,
    },
  })

  if (booking === null) {
    throw bookingNotFound()
  }

  if (booking.status !== 'COMPLETED') {
    throw reviewNotEligible()
  }

  try {
    const review = await prisma.review.create({
      data: {
        customerId,
        washingCenterId: booking.washingCenterId,
        bookingId: booking.id,
        rating: input.rating,
        comment: input.feedback ?? null,
      },
    })

    return {
      id: review.id,
      bookingId: review.bookingId,
      washingCenterId: review.washingCenterId,
      rating: review.rating,
      feedback: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    }
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw reviewAlreadyExists()
    }
    throw error
  }
}

export async function listPublicCenterReviews(centerId: number, input: PublicReviewQueryInput) {
  const center = await prisma.washingCenter.findFirst({
    where: {
      id: centerId,
      status: 'ACTIVE',
    },
    select: {
      id: true,
    },
  })

  if (center === null) {
    throw centerNotFound()
  }

  const [aggregate, reviews, totalItems] = await Promise.all([
    prisma.review.aggregate({
      where: {
        washingCenterId: centerId,
      },
      _avg: {
        rating: true,
      },
      _count: {
        id: true,
      },
    }),
    prisma.review.findMany({
      where: {
        washingCenterId: centerId,
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        customer: {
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
    prisma.review.count({
      where: {
        washingCenterId: centerId,
      },
    }),
  ])

  return {
    averageRating: aggregate._avg.rating,
    reviewCount: aggregate._count.id,
    items: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      feedback: review.comment,
      createdAt: review.createdAt,
      customerName: review.customer.name,
    })),
    pagination: {
      page: input.page,
      limit: input.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / input.limit),
    },
  } satisfies PublicReviewPage
}
