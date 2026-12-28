import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Button } from '../../../components/ui/Button'
import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { PageHeader } from '../../../components/ui/PageHeader'
import { useAsync } from '../../../hooks/useAsync'
import { useToast } from '../../../hooks/useToast'
import { getAvailability } from '../../../services/availability'
import { createBooking } from '../../../services/bookings'
import { getPublicCenter } from '../../../services/centers'
import type { VehicleCategory } from '../../../types/center'
import { getApiErrorMessage } from '../../../utils/api-errors'

function tomorrowDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}

export function BookingPage() {
  const { centerId } = useParams()
  const numericCenterId = Number(centerId)
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [vehicleType, setVehicleType] = useState<VehicleCategory>('TWO_WHEELER')
  const [date, setDate] = useState(tomorrowDate)
  const [selectedBayId, setSelectedBayId] = useState<number | null>(null)
  const [selectedStartTime, setSelectedStartTime] = useState('')
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const centerState = useAsync(() => getPublicCenter(numericCenterId), [numericCenterId])

  const availabilityLoader = useMemo(
    () =>
      serviceId === null
        ? () => Promise.resolve(null)
        : () =>
            getAvailability({
              centerId: numericCenterId,
              date,
              serviceId,
              vehicleType,
            }),
    [date, numericCenterId, serviceId, vehicleType],
  )
  const availabilityState = useAsync(availabilityLoader, [
    date,
    numericCenterId,
    serviceId,
    vehicleType,
  ])

  const submitBooking = async () => {
    if (serviceId === null || selectedBayId === null || selectedStartTime === '') {
      showToast('Select a service, bay, and start time.', 'error')
      return
    }

    if (registrationNumber.trim().length < 2) {
      showToast('Enter a valid vehicle registration number.', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      await createBooking({
        centerId: numericCenterId,
        serviceId,
        washBayId: selectedBayId,
        vehicleType,
        vehicleRegistrationNumber: registrationNumber,
        date,
        startTime: selectedStartTime,
      })
      showToast('Booking confirmed.', 'success')
      void navigate('/customer/dashboard')
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
      availabilityState.reload()
    } finally {
      setIsSubmitting(false)
    }
  }

  if (centerState.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <LoadingSkeleton lines={8} />
      </div>
    )
  }

  if (centerState.error !== null || centerState.data === null) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <ErrorState
          message={centerState.error ?? 'Center not found.'}
          onRetry={centerState.reload}
        />
      </div>
    )
  }

  const center = centerState.data

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="New booking"
        title={`Book at ${center.name}`}
        description="Choose a service, vehicle category, date, bay, and available time."
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <label htmlFor="service" className="text-sm font-semibold text-slate-800">
              Service
            </label>
            <select
              id="service"
              value={serviceId ?? ''}
              onChange={(event) => {
                setServiceId(event.target.value === '' ? null : Number(event.target.value))
                setSelectedBayId(null)
                setSelectedStartTime('')
              }}
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            >
              <option value="">Select a service</option>
              {center.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="vehicleType" className="text-sm font-semibold text-slate-800">
              Vehicle category
            </label>
            <select
              id="vehicleType"
              value={vehicleType}
              onChange={(event) => {
                setVehicleType(event.target.value as VehicleCategory)
                setSelectedBayId(null)
                setSelectedStartTime('')
              }}
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            >
              <option value="TWO_WHEELER">Two wheeler</option>
              <option value="THREE_WHEELER">Three wheeler</option>
              <option value="FOUR_WHEELER">Four wheeler</option>
            </select>
          </div>

          <div>
            <label htmlFor="date" className="text-sm font-semibold text-slate-800">
              Date
            </label>
            <input
              id="date"
              type="date"
              min={tomorrowDate()}
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setSelectedBayId(null)
                setSelectedStartTime('')
              }}
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            />
          </div>

          {availabilityState.isLoading && <LoadingSkeleton lines={4} />}
          {availabilityState.error !== null && (
            <ErrorState message={availabilityState.error} onRetry={availabilityState.reload} />
          )}
          {!availabilityState.isLoading &&
            availabilityState.error === null &&
            availabilityState.data !== null &&
            availabilityState.data.bays.map((bay) => (
              <div key={bay.bayId} className="rounded-xl border border-slate-200 p-4">
                <p className="font-semibold text-navy-950">{bay.bayName}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {bay.slots.map((slot) => (
                    <button
                      key={`${bay.bayId}-${slot.startTime}`}
                      type="button"
                      onClick={() => {
                        setSelectedBayId(bay.bayId)
                        setSelectedStartTime(slot.startTime)
                      }}
                      className={`rounded-lg border px-3 py-2 text-sm ${
                        selectedBayId === bay.bayId && selectedStartTime === slot.startTime
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-300 hover:border-teal-500'
                      }`}
                    >
                      {slot.startTime}–{slot.endTime}
                    </button>
                  ))}
                  {bay.slots.length === 0 && (
                    <p className="text-sm text-slate-500">No available slots for this bay.</p>
                  )}
                </div>
              </div>
            ))}
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-navy-950">Booking details</h2>
          <div className="mt-4">
            <label htmlFor="registration" className="text-sm font-semibold text-slate-800">
              Vehicle registration
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Booking for yourself or someone else? Enter the vehicle's registration number.
            </p>
            <input
              id="registration"
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value.toUpperCase())}
              placeholder="MH-01-AB-1234"
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            />
          </div>
          {availabilityState.data !== null && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="text-slate-600">Database price</p>
              <p className="text-xl font-bold text-navy-950">₹{availabilityState.data.price}</p>
              <p className="mt-1 text-slate-500">
                {availabilityState.data.durationMinutes} minutes
              </p>
            </div>
          )}
          <Button
            type="button"
            isLoading={isSubmitting}
            onClick={() => void submitBooking()}
            className="mt-6 w-full"
          >
            Confirm booking
          </Button>
        </aside>
      </div>
    </div>
  )
}
