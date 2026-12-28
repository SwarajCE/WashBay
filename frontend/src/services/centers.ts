import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { CenterOwnerDetails, PublicCenter, PublicCenterPage } from '../types/center'

export interface PublicCenterQuery {
  page?: number
  limit?: number
  search?: string
  city?: string
  location?: string
  vehicleCategory?: string
  serviceName?: string
  operatingDay?: string
  operatingTime?: string
  sort?: 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc'
}

export async function listPublicCenters(query: PublicCenterQuery): Promise<PublicCenterPage> {
  const response = await apiClient.get<ApiSuccessResponse<PublicCenterPage>>('/public/centers', {
    params: query,
  })
  return response.data.data
}

export async function getPublicCenter(centerId: number): Promise<PublicCenter> {
  const response = await apiClient.get<ApiSuccessResponse<PublicCenter>>(
    `/public/centers/${centerId}`,
  )
  return response.data.data
}

export async function listOwnerCenters(): Promise<CenterOwnerDetails[]> {
  const response = await apiClient.get<ApiSuccessResponse<CenterOwnerDetails[]>>('/centers')
  return response.data.data
}
