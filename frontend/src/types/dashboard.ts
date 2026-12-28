import type { BookingStatus } from './booking'
import type { VehicleCategory } from './center'

export interface OwnerDashboard {
  center: {
    id: number
    name: string
  } | null
  totalBookings: number
  todayBookings: number
  upcomingBookings: number
  completedBookings: number
  cancelledBookings: number
  recordedBookingValue: string
  statusCounts: Array<{ status: BookingStatus; count: number }>
  serviceCounts: Array<{ serviceName: string; count: number }>
  vehicleCategoryDistribution: Array<{ vehicleCategory: VehicleCategory; count: number }>
  dailyTrends: Array<{ date: string; count: number }>
  monthlyTrends: Array<{ month: string; count: number }>
}

export interface AdminDashboard {
  totalCustomers: number
  totalOwners: number
  totalCenters: number
  activeCenters: number
  totalBookings: number
  bookingStatusStatistics: Array<{ status: BookingStatus; count: number }>
  recordedBookingValue: string
  recentBookings: {
    items: Array<{
      id: number
      bookingDate: string
      startTime: string
      endTime: string
      status: BookingStatus
      serviceName: string
      vehicleCategory: VehicleCategory
      price: string
      customerName: string
      centerName: string
    }>
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
  }
  topPerformingCenters: Array<{
    centerId: number
    centerName: string
    bookingCount: number
    recordedBookingValue: string
  }>
}
