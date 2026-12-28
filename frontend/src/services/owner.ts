import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { BookingDetails, BookingPage } from '../types/booking'
import type { OwnerDashboard } from '../types/dashboard'

export async function getOwnerDashboard(params: {
  centerId?: number
  dateFrom?: string
  dateTo?: string
}): Promise<OwnerDashboard> {
  const response = await apiClient.get<ApiSuccessResponse<OwnerDashboard>>('/owner/dashboard', {
    params,
  })
  return response.data.data
}

export async function listOwnerBookings(params: {
  page?: number
  limit?: number
  status?: string
  date?: string
  serviceId?: number
  vehicleType?: string
}): Promise<BookingPage> {
  const response = await apiClient.get<ApiSuccessResponse<BookingPage>>('/owner/bookings', {
    params,
  })
  return response.data.data
}

export async function updateOwnerBookingStatus(
  bookingId: number,
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
  reason?: string,
): Promise<BookingDetails> {
  const response = await apiClient.patch<ApiSuccessResponse<BookingDetails>>(
    `/owner/bookings/${bookingId}/status`,
    reason === undefined ? { status } : { status, reason },
  )
  return response.data.data
}
