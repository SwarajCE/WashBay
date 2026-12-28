import type { VehicleCategory } from './center'

export type BookingStatus = 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'

export interface BookingDetails {
  id: number
  customerId: number
  washingCenterId: number
  washingCenter: {
    id: number
    name: string
    city: string
    state: string
    timezone: string
  }
  washBayId: number
  washBay: {
    id: number
    name: string
    status: string
  }
  serviceId: number
  service: {
    id: number
    name: string
    status: string
  }
  bookingDate: string
  startTime: string
  endTime: string
  vehicleCategory: VehicleCategory
  vehicleRegistrationNumber: string
  serviceName: string
  price: string
  durationMinutes: number
  status: BookingStatus
  cancellationReason: string | null
  cancelledAt: string | null
  createdAt: string
  updatedAt: string
  statusHistory: Array<{
    id: number
    fromStatus: BookingStatus | null
    toStatus: BookingStatus
    reason: string | null
    createdAt: string
  }>
}

export interface BookingPage {
  items: BookingDetails[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

export interface BookingCreateInput {
  centerId: number
  serviceId: number
  washBayId: number
  vehicleType: VehicleCategory
  vehicleRegistrationNumber: string
  date: string
  startTime: string
}
