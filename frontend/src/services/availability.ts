import { apiClient } from '../api/client'
import type { ApiSuccessResponse } from '../types/api'
import type { VehicleCategory } from '../types/center'

export interface AvailabilityResult {
  centerId: number
  date: string
  serviceId: number
  vehicleType: VehicleCategory
  price: string
  durationMinutes: number
  bays: Array<{
    bayId: number
    bayName: string
    slots: Array<{
      startTime: string
      endTime: string
      available: true
    }>
  }>
}

export async function getAvailability(params: {
  centerId: number
  date: string
  serviceId: number
  vehicleType: VehicleCategory
}): Promise<AvailabilityResult> {
  const response = await apiClient.get<ApiSuccessResponse<AvailabilityResult>>('/availability', {
    params,
  })
  return response.data.data
}
