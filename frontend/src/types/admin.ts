import type { UserRole } from './auth'
import type { BookingStatus } from './booking'
import type { CenterStatus, VehicleCategory } from './center'

export interface AdminUser {
  id: number
  email: string
  name: string
  phone: string | null
  role: UserRole
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminCenter {
  id: number
  ownerId: number
  name: string
  email: string
  phone: string | null
  address: string
  city: string
  state: string
  postalCode: string
  status: CenterStatus
  createdAt: string
  updatedAt: string
  owner: {
    id: number
    name: string
    email: string
  }
}

export interface AdminBooking {
  id: number
  bookingDate: string
  startTime: string
  endTime: string
  status: BookingStatus
  serviceName: string
  vehicleCategory: VehicleCategory
  price: string
  customer: {
    id: number
    name: string
    email: string
  }
  washingCenter: {
    id: number
    name: string
    owner: {
      id: number
      name: string
      email: string
    }
  }
}
