import { Building2, CalendarCheck, CheckCircle2, Clock3, XCircle } from 'lucide-react'
import { useState } from 'react'

import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { useAsync } from '../../../hooks/useAsync'
import { listOwnerCenters } from '../../../services/centers'
import { getOwnerDashboard } from '../../../services/owner'

export function OwnerDashboardPage() {
  const [centerId, setCenterId] = useState<number | undefined>(undefined)
  const centersState = useAsync(listOwnerCenters, [])
  const dashboardState = useAsync(
    () => getOwnerDashboard(centerId === undefined ? {} : { centerId }),
    [centerId],
  )

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Center owner dashboard</h1>
          <p className="mt-2 text-slate-600">Booking activity for your centers.</p>
        </div>
        {centersState.data !== null && (
          <select
            value={centerId ?? ''}
            onChange={(event) =>
              setCenterId(event.target.value === '' ? undefined : Number(event.target.value))
            }
            className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="">All owned centers</option>
            {centersState.data.map((center) => (
              <option key={center.id} value={center.id}>
                {center.name}
              </option>
            ))}
          </select>
        )}
      </div>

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
                  label: 'Total bookings',
                  value: dashboardState.data.totalBookings,
                  icon: CalendarCheck,
                },
                {
                  label: 'Today',
                  value: dashboardState.data.todayBookings,
                  icon: Clock3,
                },
                {
                  label: 'Upcoming',
                  value: dashboardState.data.upcomingBookings,
                  icon: Building2,
                },
                {
                  label: 'Completed',
                  value: dashboardState.data.completedBookings,
                  icon: CheckCircle2,
                },
                {
                  label: 'Cancelled',
                  value: dashboardState.data.cancelledBookings,
                  icon: XCircle,
                },
              ].map((stat) => (
                <article
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <stat.icon className="h-5 w-5 text-teal-600" />
                  <p className="mt-3 text-2xl font-bold text-navy-950">{stat.value}</p>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                </article>
              ))}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-bold text-navy-950">Service-wise bookings</h2>
                <div className="mt-4 space-y-3">
                  {dashboardState.data.serviceCounts.map((item) => (
                    <div key={item.serviceName} className="flex justify-between text-sm">
                      <span className="text-slate-600">{item.serviceName}</span>
                      <span className="font-semibold text-navy-950">{item.count}</span>
                    </div>
                  ))}
                  {dashboardState.data.serviceCounts.length === 0 && (
                    <p className="text-sm text-slate-500">No service data for this filter.</p>
                  )}
                </div>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-bold text-navy-950">Vehicle categories</h2>
                <div className="mt-4 space-y-3">
                  {dashboardState.data.vehicleCategoryDistribution.map((item) => (
                    <div key={item.vehicleCategory} className="flex justify-between text-sm">
                      <span className="text-slate-600">
                        {item.vehicleCategory.replaceAll('_', ' ')}
                      </span>
                      <span className="font-semibold text-navy-950">{item.count}</span>
                    </div>
                  ))}
                  {dashboardState.data.vehicleCategoryDistribution.length === 0 && (
                    <p className="text-sm text-slate-500">No vehicle data for this filter.</p>
                  )}
                </div>
              </article>
            </div>

            <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-bold text-navy-950">Daily trend</h2>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {dashboardState.data.dailyTrends.map((item) => (
                  <div key={item.date} className="rounded-lg bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-navy-950">{item.date}</p>
                    <p className="text-sm text-slate-500">{item.count} bookings</p>
                  </div>
                ))}
                {dashboardState.data.dailyTrends.length === 0 && (
                  <p className="text-sm text-slate-500">No trend data for this filter.</p>
                )}
              </div>
            </article>

            <p className="mt-6 text-sm text-slate-500">
              Recorded booking value: ₹{dashboardState.data.recordedBookingValue}. This is not
              collected revenue.
            </p>
          </>
        )}
    </section>
  )
}
