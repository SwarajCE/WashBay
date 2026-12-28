import { useState } from 'react'

import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { Pagination } from '../../../components/ui/Pagination'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAsync } from '../../../hooks/useAsync'
import { useToast } from '../../../hooks/useToast'
import { listOwnerBookings, updateOwnerBookingStatus } from '../../../services/owner'
import { getApiErrorMessage } from '../../../utils/api-errors'

export function OwnerBookingsPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [date, setDate] = useState('')
  const [vehicleType, setVehicleType] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()
  const bookingsState = useAsync(
    () =>
      listOwnerBookings({
        page,
        limit: 10,
        ...(status === '' ? {} : { status }),
        ...(date === '' ? {} : { date }),
        ...(vehicleType === '' ? {} : { vehicleType }),
      }),
    [date, page, status, vehicleType],
  )

  const updateStatus = async (
    bookingId: number,
    nextStatus: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED',
  ) => {
    setIsSubmitting(true)
    try {
      await updateOwnerBookingStatus(bookingId, nextStatus)
      showToast('Booking status updated.', 'success')
      bookingsState.reload()
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-bold text-navy-950">Center bookings</h1>
      <p className="mt-2 text-slate-600">Manage bookings for your owned centers only.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="">All statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <input
          type="date"
          value={date}
          onChange={(event) => {
            setDate(event.target.value)
            setPage(1)
          }}
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <select
          value={vehicleType}
          onChange={(event) => {
            setVehicleType(event.target.value)
            setPage(1)
          }}
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="">All vehicle types</option>
          <option value="TWO_WHEELER">2W</option>
          <option value="THREE_WHEELER">3W</option>
          <option value="FOUR_WHEELER">4W</option>
        </select>
      </div>

      <div className="mt-6">
        {bookingsState.isLoading && <LoadingSkeleton lines={7} />}
        {bookingsState.error !== null && (
          <ErrorState message={bookingsState.error} onRetry={bookingsState.reload} />
        )}
        {!bookingsState.isLoading &&
          bookingsState.error === null &&
          bookingsState.data !== null &&
          bookingsState.data.items.map((booking) => (
            <article
              key={booking.id}
              className="mb-4 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-navy-950">
                    {booking.washingCenter.name} · {booking.serviceName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Bay {booking.washBay.name} · {booking.vehicleRegistrationNumber}
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </div>
              <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
                <p>{booking.bookingDate}</p>
                <p>{new Date(booking.startTime).toLocaleString()}</p>
                <p>₹{booking.price}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {booking.status === 'CONFIRMED' && (
                  <>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void updateStatus(booking.id, 'IN_PROGRESS')}
                      className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white"
                    >
                      Mark in progress
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void updateStatus(booking.id, 'CANCELLED')}
                      className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700"
                    >
                      Cancel
                    </button>
                  </>
                )}
                {booking.status === 'IN_PROGRESS' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void updateStatus(booking.id, 'COMPLETED')}
                    className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Mark completed
                  </button>
                )}
              </div>
              {booking.statusHistory.length > 0 && (
                <details className="mt-4 text-sm text-slate-600">
                  <summary className="cursor-pointer font-semibold">Status history</summary>
                  <ul className="mt-2 space-y-1">
                    {booking.statusHistory.map((history) => (
                      <li key={history.id}>
                        {history.fromStatus ?? 'New'} → {history.toStatus}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          ))}
        {!bookingsState.isLoading &&
          bookingsState.error === null &&
          bookingsState.data !== null &&
          bookingsState.data.items.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
              No bookings match these filters.
            </p>
          )}
        {!bookingsState.isLoading &&
          bookingsState.error === null &&
          bookingsState.data !== null && (
            <Pagination
              page={bookingsState.data.pagination.page}
              totalPages={bookingsState.data.pagination.totalPages}
              onPageChange={setPage}
            />
          )}
      </div>
    </section>
  )
}
