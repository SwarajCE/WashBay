import { apiClient } from '../api/client'
import type { AdminBooking, AdminCenter, AdminUser } from '../types/admin'
import type { ApiSuccessResponse } from '../types/api'
import type { AdminDashboard } from '../types/dashboard'

export interface Paginated<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const response = await apiClient.get<ApiSuccessResponse<AdminDashboard>>('/admin/dashboard')
  return response.data.data
}

export async function listAdminUsers(params: {
  page?: number
  limit?: number
  role?: string
  search?: string
}): Promise<Paginated<AdminUser>> {
  const response = await apiClient.get<ApiSuccessResponse<Paginated<AdminUser>>>('/admin/users', {
    params,
  })
  return response.data.data
}

export async function listAdminCenters(params: {
  page?: number
  limit?: number
  status?: string
  search?: string
}): Promise<Paginated<AdminCenter>> {
  const response = await apiClient.get<ApiSuccessResponse<Paginated<AdminCenter>>>(
    '/admin/centers',
    { params },
  )
  return response.data.data
}

export async function updateAdminCenterStatus(
  centerId: number,
  status: 'ACTIVE' | 'SUSPENDED',
): Promise<AdminCenter> {
  const response = await apiClient.patch<ApiSuccessResponse<AdminCenter>>(
    `/admin/centers/${centerId}/status`,
    { status },
  )
  return response.data.data
}

export async function updateAdminUserStatus(userId: number, isActive: boolean): Promise<AdminUser> {
  const response = await apiClient.patch<ApiSuccessResponse<AdminUser>>(
    `/admin/users/${userId}/status`,
    { isActive },
  )
  return response.data.data
}

export async function listAdminBookings(params: {
  page?: number
  limit?: number
  status?: string
  date?: string
}): Promise<Paginated<AdminBooking>> {
  const response = await apiClient.get<ApiSuccessResponse<Paginated<AdminBooking>>>(
    '/admin/bookings',
    { params },
  )
  return response.data.data
}
