import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { BookingCreateInput, BookingDetails, BookingPage } from '../types/booking'

export async function createBooking(input: BookingCreateInput): Promise<BookingDetails> {
  const response = await apiClient.post<ApiSuccessResponse<BookingDetails>>('/bookings', input)
  return response.data.data
}

export async function listCustomerBookings(params: {
  page?: number
  limit?: number
  status?: string
  date?: string
}): Promise<BookingPage> {
  const response = await apiClient.get<ApiSuccessResponse<BookingPage>>('/bookings', {
    params,
  })
  return response.data.data
}

export async function cancelBooking(bookingId: number, reason?: string): Promise<BookingDetails> {
  const response = await apiClient.patch<ApiSuccessResponse<BookingDetails>>(
    `/bookings/${bookingId}/cancel`,
    reason === undefined ? {} : { reason },
  )
  return response.data.data
}

export async function submitReview(
  bookingId: number,
  input: { rating: number; feedback?: string },
): Promise<unknown> {
  const response = await apiClient.post<ApiSuccessResponse<unknown>>(
    `/bookings/${bookingId}/review`,
    input,
  )
  return response.data.data
}
