import { CalendarDays, Mail, MapPin, Phone, Star } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { useAsync } from '../../../hooks/useAsync'
import { getPublicCenter } from '../../../services/centers'
import { listPublicReviews } from '../../../services/reviews'

export function CenterDetailsPage() {
  const { centerId } = useParams()
  const numericCenterId = Number(centerId)
  const centerState = useAsync(() => getPublicCenter(numericCenterId), [numericCenterId])
  const reviewState = useAsync(() => listPublicReviews(numericCenterId), [numericCenterId])

  if (centerState.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <LoadingSkeleton lines={8} />
      </div>
    )
  }

  if (centerState.error !== null || centerState.data === null) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <ErrorState
          message={centerState.error ?? 'Center not found.'}
          onRetry={centerState.reload}
        />
      </div>
    )
  }

  const center = centerState.data

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">
            Washing center
          </p>
          <h1 className="mt-2 text-4xl font-bold text-navy-950">{center.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-slate-600">
            <MapPin className="h-4 w-4" />
            {center.address}, {center.city}, {center.state} {center.postalCode}
          </p>
          <p className="mt-5 max-w-3xl leading-7 text-slate-600">{center.description}</p>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Available services</h2>
            <div className="mt-5 grid gap-4">
              {center.services.map((service) => (
                <article
                  key={service.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <h3 className="text-lg font-semibold text-navy-950">{service.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">{service.description}</p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {service.pricings.map((pricing) => (
                      <div key={pricing.id} className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-500">
                          {pricing.vehicleCategory.replaceAll('_', ' ')}
                        </p>
                        <p className="mt-1 font-bold text-navy-950">₹{pricing.price}</p>
                        <p className="text-xs text-slate-500">{pricing.durationMinutes} minutes</p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Operating hours</h2>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {center.operatingHours.map((hour) => (
                <div
                  key={hour.dayOfWeek}
                  className="rounded-lg border border-slate-200 bg-white p-4"
                >
                  <p className="font-semibold text-navy-950">{hour.dayOfWeek}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {hour.isClosed ? 'Closed' : `${hour.openTime} – ${hour.closeTime}`}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Customer reviews</h2>
            {reviewState.isLoading && <LoadingSkeleton lines={3} />}
            {reviewState.error !== null && (
              <ErrorState message={reviewState.error} onRetry={reviewState.reload} />
            )}
            {!reviewState.isLoading &&
              reviewState.error === null &&
              reviewState.data !== null &&
              reviewState.data.items.length === 0 && (
                <EmptyState
                  icon={Star}
                  title="No reviews yet"
                  message="Completed customer reviews will appear here."
                />
              )}
            {!reviewState.isLoading &&
              reviewState.error === null &&
              reviewState.data !== null &&
              reviewState.data.items.length > 0 && (
                <div className="mt-5 space-y-3">
                  <p className="font-semibold text-navy-950">
                    {reviewState.data.averageRating?.toFixed(1)} average ·{' '}
                    {reviewState.data.reviewCount} reviews
                  </p>
                  {reviewState.data.items.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <p className="font-semibold text-navy-950">{review.customerName}</p>
                      <p className="mt-1 text-sm text-amber-600">{'★'.repeat(review.rating)}</p>
                      {review.feedback !== null && (
                        <p className="mt-2 text-sm text-slate-600">{review.feedback}</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-navy-950">Plan your wash</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4" /> {center.phone ?? 'Contact unavailable'}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> {center.email}
            </p>
            <p className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" /> {center.activeBayCount} active bays
            </p>
          </div>
          <Link
            to={`/booking/${center.id}`}
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-teal-600 px-4 font-semibold text-white hover:bg-teal-700"
          >
            Book a wash
          </Link>
        </aside>
      </div>
    </div>
  )
}
