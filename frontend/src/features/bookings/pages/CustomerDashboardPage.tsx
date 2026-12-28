import { CalendarCheck, Search, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { Pagination } from '../../../components/ui/Pagination'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAsync } from '../../../hooks/useAsync'
import { useToast } from '../../../hooks/useToast'
import { cancelBooking, listCustomerBookings, submitReview } from '../../../services/bookings'
import { getApiErrorMessage } from '../../../utils/api-errors'

export function CustomerDashboardPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [cancelId, setCancelId] = useState<number | null>(null)
  const [reviewId, setReviewId] = useState<number | null>(null)
  const [rating, setRating] = useState(5)
  const [feedback, setFeedback] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { showToast } = useToast()
  const bookingsState = useAsync(
    () => listCustomerBookings(status === '' ? { page, limit: 10 } : { page, limit: 10, status }),
    [page, status],
  )

  const confirmCancellation = async () => {
    if (cancelId === null) {
      return
    }

    setIsSubmitting(true)
    try {
      await cancelBooking(cancelId)
      showToast('Booking cancelled.', 'success')
      setCancelId(null)
      bookingsState.reload()
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const submitCustomerReview = async () => {
    if (reviewId === null) {
      return
    }

    setIsSubmitting(true)
    try {
      await submitReview(
        reviewId,
        feedback.trim() === '' ? { rating } : { rating, feedback: feedback.trim() },
      )
      showToast('Review submitted.', 'success')
      setReviewId(null)
      setFeedback('')
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Customer dashboard</h1>
          <p className="mt-2 text-slate-600">Manage your bookings and discover washing centers.</p>
        </div>

        <Link
          to="/centers"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
        >
          <Search className="h-4 w-4" />
          Find a Wash
        </Link>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <label htmlFor="booking-status" className="text-sm font-semibold text-slate-700">
          Filter status
        </label>
        <select
          id="booking-status"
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
          <option value="NO_SHOW">No show</option>
        </select>
      </div>

      <div className="mt-6">
        {bookingsState.isLoading && <LoadingSkeleton lines={6} />}
        {bookingsState.error !== null && (
          <ErrorState message={bookingsState.error} onRetry={bookingsState.reload} />
        )}
        {!bookingsState.isLoading &&
          bookingsState.error === null &&
          bookingsState.data !== null &&
          bookingsState.data.items.length === 0 && (
            <EmptyState
              icon={CalendarCheck}
              title="No bookings found"
              message="Create a booking from a washing center to see it here."
            />
          )}
        {!bookingsState.isLoading &&
          bookingsState.error === null &&
          bookingsState.data !== null &&
          bookingsState.data.items.length > 0 && (
            <>
              <div className="grid gap-4">
                {bookingsState.data.items.map((booking) => (
                  <article
                    key={booking.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold text-navy-950">
                          {booking.washingCenter.name}
                        </h2>
                        <p className="text-sm text-slate-600">
                          {booking.serviceName} · {booking.washBay.name}
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                    <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
                      <p>
                        <span className="font-semibold text-slate-800">Vehicle:</span>{' '}
                        {booking.vehicleCategory.replaceAll('_', ' ')}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-800">Registration:</span>{' '}
                        {booking.vehicleRegistrationNumber}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-800">Date:</span>{' '}
                        {booking.bookingDate}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-800">Start:</span>{' '}
                        {new Date(booking.startTime).toLocaleString()}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-800">Price:</span> ₹
                        {booking.price}
                      </p>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      {booking.status === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={() => setCancelId(booking.id)}
                          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700"
                        >
                          Cancel booking
                        </button>
                      )}
                      {booking.status === 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => setReviewId(booking.id)}
                          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white"
                        >
                          <Star className="h-4 w-4" />
                          Leave review
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <div className="mt-8">
                <Pagination
                  page={bookingsState.data.pagination.page}
                  totalPages={bookingsState.data.pagination.totalPages}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
      </div>

      <ConfirmDialog
        title="Cancel this booking?"
        message="The booking slot will become available again."
        confirmLabel="Cancel booking"
        isOpen={cancelId !== null}
        isSubmitting={isSubmitting}
        onConfirm={() => void confirmCancellation()}
        onCancel={() => setCancelId(null)}
      />

      {reviewId !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-navy-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold text-navy-950">Leave a review</h2>
            <label htmlFor="rating" className="mt-4 block text-sm font-semibold text-slate-700">
              Rating
            </label>
            <select
              id="rating"
              value={rating}
              onChange={(event) => setRating(Number(event.target.value))}
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} stars
                </option>
              ))}
            </select>
            <label htmlFor="feedback" className="mt-4 block text-sm font-semibold text-slate-700">
              Feedback
            </label>
            <textarea
              id="feedback"
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              rows={4}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void submitCustomerReview()}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Submit review
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
