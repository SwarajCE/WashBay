import { Building2, CalendarCheck, Users, Wallet } from 'lucide-react'

import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAsync } from '../../../hooks/useAsync'
import { getAdminDashboard } from '../../../services/admin'

export function AdminDashboardPage() {
  const dashboardState = useAsync(getAdminDashboard, [])

  return (
    <section>
      <h1 className="text-2xl font-bold text-navy-950">Platform administration</h1>
      <p className="mt-2 text-slate-600">Platform-wide center and user management.</p>
      {dashboardState.isLoading && (
        <div className="mt-8">
          <LoadingSkeleton lines={8} />
        </div>
      )}
      {dashboardState.error !== null && (
        <div className="mt-8">
          <ErrorState message={dashboardState.error} onRetry={dashboardState.reload} />
        </div>
      )}
      {!dashboardState.isLoading &&
        dashboardState.error === null &&
        dashboardState.data !== null && (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: 'Customers',
                  value: dashboardState.data.totalCustomers,
                  icon: Users,
                },
                {
                  label: 'Owners',
                  value: dashboardState.data.totalOwners,
                  icon: Users,
                },
                {
                  label: 'Centers',
                  value: dashboardState.data.totalCenters,
                  icon: Building2,
                },
                {
                  label: 'Bookings',
                  value: dashboardState.data.totalBookings,
                  icon: CalendarCheck,
                },
                {
                  label: 'Recorded value',
                  value: `₹${dashboardState.data.recordedBookingValue}`,
                  icon: Wallet,
                },
              ].map((stat) => (
                <article
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <stat.icon className="h-5 w-5 text-teal-600" />
                  <p className="mt-3 text-xl font-bold text-navy-950">{stat.value}</p>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                </article>
              ))}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-bold text-navy-950">Booking statuses</h2>
                <div className="mt-4 space-y-3">
                  {dashboardState.data.bookingStatusStatistics.map((item) => (
                    <div key={item.status} className="flex items-center justify-between">
                      <StatusBadge status={item.status} />
                      <span className="font-semibold text-navy-950">{item.count}</span>
                    </div>
                  ))}
                </div>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-bold text-navy-950">Top performing centers</h2>
                <div className="mt-4 space-y-3">
                  {dashboardState.data.topPerformingCenters.map((center) => (
                    <div key={center.centerId} className="flex justify-between text-sm">
                      <span className="text-slate-600">{center.centerName}</span>
                      <span className="font-semibold text-navy-950">
                        {center.bookingCount} bookings
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-bold text-navy-950">Recent bookings</h2>
              <div className="mt-4 space-y-3">
                {dashboardState.data.recentBookings.items.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"
                  >
                    <div>
                      <p className="font-semibold text-navy-950">
                        {booking.centerName} · {booking.serviceName}
                      </p>
                      <p className="text-sm text-slate-500">
                        {booking.customerName} · {booking.bookingDate}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                ))}
              </div>
            </article>
          </>
        )}
    </section>
  )
}
