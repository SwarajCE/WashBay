import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { CenterOwnerDetails, CenterService } from '../types/center'

export interface CenterCreateInput {
  name: string
  description?: string
  email: string
  phone?: string
  address: string
  city: string
  state: string
  postalCode: string
  timezone: string
  bayCount: number
  operatingHours: Array<{
    dayOfWeek: string
    isClosed: boolean
    openTime?: string | null
    closeTime?: string | null
  }>
}

export async function createOwnerCenter(input: CenterCreateInput): Promise<CenterOwnerDetails> {
  const response = await apiClient.post<ApiSuccessResponse<CenterOwnerDetails>>('/centers', input)
  return response.data.data
}

export async function updateOwnerCenter(
  centerId: number,
  input: Partial<{
    name: string
    description: string | null
    email: string
    phone: string | null
    address: string
    city: string
    state: string
    postalCode: string
    timezone: string
  }>,
): Promise<CenterOwnerDetails> {
  const response = await apiClient.patch<ApiSuccessResponse<CenterOwnerDetails>>(
    `/centers/${centerId}`,
    input,
  )
  return response.data.data
}

export async function updateOwnerCenterStatus(
  centerId: number,
  status: 'ACTIVE' | 'SUSPENDED',
): Promise<CenterOwnerDetails> {
  const response = await apiClient.patch<ApiSuccessResponse<CenterOwnerDetails>>(
    `/centers/${centerId}/status`,
    { status },
  )
  return response.data.data
}

export async function updateOperatingHours(
  centerId: number,
  operatingHours: CenterCreateInput['operatingHours'],
): Promise<CenterOwnerDetails> {
  const response = await apiClient.put<ApiSuccessResponse<CenterOwnerDetails>>(
    `/centers/${centerId}/operating-hours`,
    operatingHours,
  )
  return response.data.data
}

export async function updateBayCount(
  centerId: number,
  bayCount: number,
): Promise<CenterOwnerDetails> {
  const response = await apiClient.put<ApiSuccessResponse<CenterOwnerDetails>>(
    `/centers/${centerId}/bays/count`,
    { bayCount },
  )
  return response.data.data
}

export async function addWashBay(
  centerId: number,
  input: { name?: string; description?: string },
): Promise<unknown> {
  const response = await apiClient.post<ApiSuccessResponse<unknown>>(
    `/centers/${centerId}/bays`,
    input,
  )
  return response.data.data
}

export async function listOwnerServices(centerId: number): Promise<CenterService[]> {
  const response = await apiClient.get<ApiSuccessResponse<CenterService[]>>(
    `/centers/${centerId}/services`,
  )
  return response.data.data
}

export async function createOwnerService(
  centerId: number,
  input: { name: string; description?: string },
): Promise<CenterService> {
  const response = await apiClient.post<ApiSuccessResponse<CenterService>>(
    `/centers/${centerId}/services`,
    input,
  )
  return response.data.data
}

export async function updateOwnerServiceStatus(
  centerId: number,
  serviceId: number,
  status: 'ACTIVE' | 'INACTIVE',
): Promise<CenterService> {
  const response = await apiClient.patch<ApiSuccessResponse<CenterService>>(
    `/centers/${centerId}/services/${serviceId}/status`,
    { status },
  )
  return response.data.data
}

export async function updateServicePricing(
  centerId: number,
  serviceId: number,
  pricing: Array<{
    vehicleCategory: 'TWO_WHEELER' | 'THREE_WHEELER' | 'FOUR_WHEELER'
    price: number
    durationMinutes: number
  }>,
): Promise<CenterService> {
  const response = await apiClient.put<ApiSuccessResponse<CenterService>>(
    `/centers/${centerId}/services/${serviceId}/pricing`,
    pricing,
  )
  return response.data.data
}
