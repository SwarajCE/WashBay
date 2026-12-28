import { useState } from 'react'

import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAsync } from '../../../hooks/useAsync'
import { useToast } from '../../../hooks/useToast'
import {
  listAdminBookings,
  listAdminCenters,
  listAdminUsers,
  updateAdminCenterStatus,
  updateAdminUserStatus,
} from '../../../services/admin'
import { getApiErrorMessage } from '../../../utils/api-errors'

type AdminTab = 'users' | 'centers' | 'bookings'

export function AdminManagementPage() {
  const [tab, setTab] = useState<AdminTab>('users')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()
  const usersState = useAsync(() => listAdminUsers({ page: 1, limit: 100 }), [tab])
  const centersState = useAsync(() => listAdminCenters({ page: 1, limit: 100 }), [tab])
  const bookingsState = useAsync(() => listAdminBookings({ page: 1, limit: 100 }), [tab])

  const runAction = async (action: () => Promise<unknown>, message: string) => {
    setIsSubmitting(true)
    try {
      await action()
      showToast(message, 'success')
      usersState.reload()
      centersState.reload()
      bookingsState.reload()
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-bold text-navy-950">Platform management</h1>
      <p className="mt-2 text-slate-600">Manage users, centers, and platform-wide bookings.</p>

      <div className="mt-6 flex gap-2 rounded-xl bg-slate-100 p-1">
        {(['users', 'centers', 'bookings'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize ${
              tab === item ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'users' && (
          <>
            {usersState.isLoading && <LoadingSkeleton lines={6} />}
            {usersState.error !== null && (
              <ErrorState message={usersState.error} onRetry={usersState.reload} />
            )}
            {!usersState.isLoading &&
              usersState.error === null &&
              usersState.data !== null &&
              usersState.data.items.map((user) => (
                <article
                  key={user.id}
                  className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="font-semibold text-navy-950">{user.name}</p>
                    <p className="text-sm text-slate-600">
                      {user.email} · {user.role}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={user.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        void runAction(
                          () => updateAdminUserStatus(user.id, !user.isActive),
                          'User status updated.',
                        )
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                    >
                      {user.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </article>
              ))}
          </>
        )}

        {tab === 'centers' && (
          <>
            {centersState.isLoading && <LoadingSkeleton lines={6} />}
            {centersState.error !== null && (
              <ErrorState message={centersState.error} onRetry={centersState.reload} />
            )}
            {!centersState.isLoading &&
              centersState.error === null &&
              centersState.data !== null &&
              centersState.data.items.map((center) => (
                <article
                  key={center.id}
                  className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="font-semibold text-navy-950">{center.name}</p>
                    <p className="text-sm text-slate-600">
                      {center.city} · Owner: {center.owner.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={center.status} />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        void runAction(
                          () =>
                            updateAdminCenterStatus(
                              center.id,
                              center.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                            ),
                          'Center status updated.',
                        )
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                    >
                      {center.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </button>
                  </div>
                </article>
              ))}
          </>
        )}

        {tab === 'bookings' && (
          <>
            {bookingsState.isLoading && <LoadingSkeleton lines={6} />}
            {bookingsState.error !== null && (
              <ErrorState message={bookingsState.error} onRetry={bookingsState.reload} />
            )}
            {!bookingsState.isLoading &&
              bookingsState.error === null &&
              bookingsState.data !== null &&
              bookingsState.data.items.map((booking) => (
                <article
                  key={booking.id}
                  className="mb-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-navy-950">
                        {booking.washingCenter.name} · {booking.serviceName}
                      </p>
                      <p className="text-sm text-slate-600">
                        {booking.customer.name} · {booking.bookingDate}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                </article>
              ))}
          </>
        )}
      </div>
    </section>
  )
}
