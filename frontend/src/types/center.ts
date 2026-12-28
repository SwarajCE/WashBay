export type VehicleCategory = 'TWO_WHEELER' | 'THREE_WHEELER' | 'FOUR_WHEELER'
export type CenterStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED'
export type BayStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
export type ServiceStatus = 'ACTIVE' | 'INACTIVE'

export interface ServicePricing {
  id: number
  vehicleCategory: VehicleCategory
  price: string
  durationMinutes: number
}

export interface CenterService {
  id: number
  name: string
  description: string | null
  status: ServiceStatus
  pricings: ServicePricing[]
}

export interface PublicCenter {
  id: number
  name: string
  description: string | null
  email: string
  phone: string | null
  address: string
  city: string
  state: string
  postalCode: string
  timezone: string
  latitude: string | null
  longitude: string | null
  operatingHours: Array<{
    dayOfWeek: string
    openTime: string | null
    closeTime: string | null
    isClosed: boolean
  }>
  activeBayCount: number
  services: CenterService[]
  minimumPrice: string | null
}

export interface PublicCenterPage {
  items: PublicCenter[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}

export interface CenterDetails extends PublicCenter {
  washBays: Array<{
    id: number
    name: string
    description: string | null
    status: BayStatus
    createdAt: string
    updatedAt: string
  }>
}

export interface CenterOwnerDetails {
  id: number
  name: string
  description: string | null
  email: string
  phone: string | null
  address: string
  city: string
  state: string
  postalCode: string
  timezone: string
  latitude: string | null
  longitude: string | null
  status: CenterStatus
  createdAt: string
  updatedAt: string
  operatingHours: Array<{
    id: number
    dayOfWeek: string
    openTime: string | null
    closeTime: string | null
    isClosed: boolean
  }>
  washBays: Array<{
    id: number
    name: string
    description: string | null
    status: BayStatus
    createdAt: string
    updatedAt: string
  }>
}
