import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { AdminDashboardPage } from '../features/admin/pages/AdminDashboardPage'
import { AdminManagementPage } from '../features/admin/pages/AdminManagementPage'
import { LoginPage } from '../features/auth/pages/LoginPage'
import { RegistrationPage } from '../features/auth/pages/RegistrationPage'
import { BookingPage } from '../features/bookings/pages/BookingPage'
import { CustomerDashboardPage } from '../features/bookings/pages/CustomerDashboardPage'
import { CenterDetailsPage } from '../features/centers/pages/CenterDetailsPage'
import { CentersPage } from '../features/centers/pages/CentersPage'
import { OwnerBookingsPage } from '../features/owner/pages/OwnerBookingsPage'
import { OwnerCentersPage } from '../features/owner/pages/OwnerCentersPage'
import { OwnerDashboardPage } from '../features/owner/pages/OwnerDashboardPage'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { HomePage } from '../pages/HomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProtectedRoute } from './ProtectedRoute'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="centers" element={<CentersPage />} />
          <Route path="centers/:centerId" element={<CenterDetailsPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegistrationPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="customer/dashboard" element={<CustomerDashboardPage />} />
            <Route path="booking/:centerId" element={<BookingPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['CENTER_OWNER']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="owner/dashboard" element={<OwnerDashboardPage />} />
            <Route path="owner/centers" element={<OwnerCentersPage />} />
            <Route path="owner/bookings" element={<OwnerBookingsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="admin/manage" element={<AdminManagementPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
