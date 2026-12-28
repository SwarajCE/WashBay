import { Building2, Plus } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'

import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { PageHeader } from '../../../components/ui/PageHeader'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAsync } from '../../../hooks/useAsync'
import { useToast } from '../../../hooks/useToast'
import { listOwnerCenters } from '../../../services/centers'
import {
  addWashBay,
  type CenterCreateInput,
  createOwnerCenter,
  createOwnerService,
  listOwnerServices,
  updateBayCount,
  updateOperatingHours,
  updateOwnerCenter,
  updateOwnerCenterStatus,
  updateOwnerServiceStatus,
  updateServicePricing,
} from '../../../services/owner-centers'
import type { VehicleCategory } from '../../../types/center'
import { getApiErrorMessage } from '../../../utils/api-errors'

const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const

interface OperatingHourState {
  dayOfWeek: (typeof days)[number]
  isClosed: boolean
  openTime: string | null
  closeTime: string | null
}

function defaultOperatingHours(): OperatingHourState[] {
  return days.map((day) => ({
    dayOfWeek: day,
    isClosed: day === 'SUNDAY',
    openTime: day === 'SUNDAY' ? null : '08:00',
    closeTime: day === 'SUNDAY' ? null : '18:00',
  }))
}

function getFormString(form: FormData, key: string): string {
  const value = form.get(key)
  return typeof value === 'string' ? value : ''
}

export function OwnerCentersPage() {
  const [selectedCenterId, setSelectedCenterId] = useState<number | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [operatingHours, setOperatingHours] =
    useState<OperatingHourState[]>(defaultOperatingHours())
  const [bayCount, setBayCount] = useState(1)
  const [newBayName, setNewBayName] = useState('')
  const [newServiceName, setNewServiceName] = useState('')
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null)
  const [pricing, setPricing] = useState<
    Array<{ vehicleCategory: VehicleCategory; price: number; durationMinutes: number }>
  >([
    { vehicleCategory: 'TWO_WHEELER', price: 100, durationMinutes: 20 },
    { vehicleCategory: 'THREE_WHEELER', price: 150, durationMinutes: 30 },
    { vehicleCategory: 'FOUR_WHEELER', price: 250, durationMinutes: 40 },
  ])
  const { showToast } = useToast()
  const centersState = useAsync(listOwnerCenters, [])
  const selectedCenter = centersState.data?.find((center) => center.id === selectedCenterId) ?? null
  const servicesLoader = useMemo(
    () =>
      selectedCenterId === null
        ? () => Promise.resolve([])
        : () => listOwnerServices(selectedCenterId),
    [selectedCenterId],
  )
  const servicesState = useAsync(servicesLoader, [selectedCenterId])

  const createCenter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const phone = getFormString(form, 'phone')
    const input: CenterCreateInput = {
      name: getFormString(form, 'name'),
      description: getFormString(form, 'description'),
      email: getFormString(form, 'email'),
      address: getFormString(form, 'address'),
      city: getFormString(form, 'city'),
      state: getFormString(form, 'state'),
      postalCode: getFormString(form, 'postalCode'),
      timezone: getFormString(form, 'timezone'),
      bayCount: Number(form.get('bayCount')),
      operatingHours: defaultOperatingHours(),
    }

    if (phone !== '') {
      input.phone = phone
    }

    setIsSubmitting(true)
    try {
      const center = await createOwnerCenter(input)
      showToast('Center registered.', 'success')
      setShowCreate(false)
      setSelectedCenterId(center.id)
      centersState.reload()
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const runAction = async (action: () => Promise<unknown>, successMessage: string) => {
    setIsSubmitting(true)
    try {
      await action()
      showToast(successMessage, 'success')
      centersState.reload()
      servicesState.reload()
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateCenterInfo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (selectedCenter === null) {
      return
    }
    const form = new FormData(event.currentTarget)
    const phone = getFormString(form, 'phone')
    await runAction(
      () =>
        updateOwnerCenter(selectedCenter.id, {
          name: getFormString(form, 'name'),
          email: getFormString(form, 'email'),
          phone: phone === '' ? null : phone,
          address: getFormString(form, 'address'),
          city: getFormString(form, 'city'),
          state: getFormString(form, 'state'),
          postalCode: getFormString(form, 'postalCode'),
        }),
      'Center updated.',
    )
  }

  return (
    <section>
      <PageHeader
        eyebrow="Center operations"
        title="Manage washing centers"
        description="Register centers and manage operating hours, bays, services, and pricing."
        actions={
          <Button type="button" onClick={() => setShowCreate((current) => !current)}>
            <Plus className="mr-2 h-4 w-4" />
            Register center
          </Button>
        }
      />

      {showCreate && (
        <form
          onSubmit={(event) => void createCenter(event)}
          className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
        >
          {[
            ['name', 'Center name'],
            ['email', 'Contact email'],
            ['phone', 'Phone'],
            ['address', 'Address'],
            ['city', 'City'],
            ['state', 'State'],
            ['postalCode', 'Postal code'],
            ['timezone', 'Timezone'],
          ].map(([key, label]) => (
            <label key={key} className="text-sm font-semibold text-slate-700">
              {label}
              <input
                name={key}
                required={key !== 'phone'}
                defaultValue={key === 'timezone' ? 'Asia/Kolkata' : ''}
                className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
              />
            </label>
          ))}
          <label className="text-sm font-semibold text-slate-700">
            Initial bay count
            <input
              name="bayCount"
              type="number"
              min={1}
              max={100}
              defaultValue={1}
              required
              className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            />
          </label>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
            Description
            <textarea
              name="description"
              rows={3}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <Button type="submit" isLoading={isSubmitting} className="sm:col-span-2">
            Register center
          </Button>
        </form>
      )}

      <div className="mt-8">
        {centersState.isLoading && <LoadingSkeleton lines={5} />}
        {centersState.error !== null && (
          <ErrorState message={centersState.error} onRetry={centersState.reload} />
        )}
        {!centersState.isLoading &&
          centersState.error === null &&
          centersState.data !== null &&
          centersState.data.length === 0 && (
            <EmptyState
              icon={Building2}
              title="No centers registered"
              message="Register your first washing center."
            />
          )}
        {!centersState.isLoading &&
          centersState.error === null &&
          centersState.data !== null &&
          centersState.data.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {centersState.data.map((center) => (
                <button
                  key={center.id}
                  type="button"
                  onClick={() => {
                    setSelectedCenterId(center.id)
                    setOperatingHours(
                      center.operatingHours.length === 0
                        ? defaultOperatingHours()
                        : center.operatingHours.map((hour) => ({
                            dayOfWeek: hour.dayOfWeek as OperatingHourState['dayOfWeek'],
                            isClosed: hour.isClosed,
                            openTime: hour.openTime,
                            closeTime: hour.closeTime,
                          })),
                    )
                    setBayCount(center.washBays.length)
                  }}
                  className={`rounded-2xl border p-5 text-left ${
                    selectedCenterId === center.id
                      ? 'border-teal-600 bg-teal-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-navy-950">{center.name}</h2>
                    <StatusBadge status={center.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    {center.city}, {center.state}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {center.washBays.length} bays · {center.operatingHours.length} operating rows
                  </p>
                </button>
              ))}
            </div>
          )}
      </div>

      {selectedCenter !== null && (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={(event) => void updateCenterInfo(event)}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-lg font-bold text-navy-950">Center information</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ['name', 'Center name'],
                ['email', 'Contact email'],
                ['phone', 'Phone'],
                ['address', 'Address'],
                ['city', 'City'],
                ['state', 'State'],
                ['postalCode', 'Postal code'],
              ].map(([key, label]) => (
                <label key={key} className="text-sm font-semibold text-slate-700">
                  {label}
                  <input
                    name={key}
                    defaultValue={
                      key === 'phone'
                        ? (selectedCenter.phone ?? '')
                        : key === 'name'
                          ? selectedCenter.name
                          : key === 'email'
                            ? selectedCenter.email
                            : key === 'address'
                              ? selectedCenter.address
                              : key === 'city'
                                ? selectedCenter.city
                                : key === 'state'
                                  ? selectedCenter.state
                                  : selectedCenter.postalCode
                    }
                    className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3"
                  />
                </label>
              ))}
            </div>
            <Button type="submit" isLoading={isSubmitting} className="mt-5">
              Save center
            </Button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-navy-950">Center status</h2>
            <p className="mt-2 text-sm text-slate-600">Active centers are visible to customers.</p>
            <div className="mt-4 flex gap-3">
              <Button
                type="button"
                isLoading={isSubmitting}
                onClick={() =>
                  void runAction(
                    () => updateOwnerCenterStatus(selectedCenter.id, 'ACTIVE'),
                    'Center activated.',
                  )
                }
              >
                Activate
              </Button>
              <Button
                type="button"
                variant="secondary"
                isLoading={isSubmitting}
                onClick={() =>
                  void runAction(
                    () => updateOwnerCenterStatus(selectedCenter.id, 'SUSPENDED'),
                    'Center suspended.',
                  )
                }
              >
                Suspend
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-navy-950">Operating hours</h2>
            <div className="mt-4 space-y-3">
              {operatingHours.map((hour, index) => (
                <div key={hour.dayOfWeek} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <span className="text-sm font-semibold text-slate-700">{hour.dayOfWeek}</span>
                  <input
                    type="time"
                    value={hour.openTime ?? ''}
                    disabled={hour.isClosed}
                    onChange={(event) =>
                      setOperatingHours((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, openTime: event.target.value || null }
                            : item,
                        ),
                      )
                    }
                    className="min-h-10 rounded-lg border border-slate-300 px-2"
                  />
                  <input
                    type="time"
                    value={hour.closeTime ?? ''}
                    disabled={hour.isClosed}
                    onChange={(event) =>
                      setOperatingHours((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, closeTime: event.target.value || null }
                            : item,
                        ),
                      )
                    }
                    className="min-h-10 rounded-lg border border-slate-300 px-2"
                  />
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={hour.isClosed}
                      onChange={(event) =>
                        setOperatingHours((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  isClosed: event.target.checked,
                                  openTime: event.target.checked
                                    ? null
                                    : (item.openTime ?? '08:00'),
                                  closeTime: event.target.checked
                                    ? null
                                    : (item.closeTime ?? '18:00'),
                                }
                              : item,
                          ),
                        )
                      }
                    />
                    Closed
                  </label>
                </div>
              ))}
            </div>
            <Button
              type="button"
              isLoading={isSubmitting}
              onClick={() =>
                void runAction(
                  () => updateOperatingHours(selectedCenter.id, operatingHours),
                  'Operating hours updated.',
                )
              }
              className="mt-5"
            >
              Save operating hours
            </Button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-navy-950">Wash bays</h2>
            <div className="mt-4 flex gap-3">
              <input
                type="number"
                min={1}
                max={100}
                value={bayCount}
                onChange={(event) => setBayCount(Number(event.target.value))}
                className="min-h-11 w-28 rounded-lg border border-slate-300 px-3"
              />
              <Button
                type="button"
                isLoading={isSubmitting}
                onClick={() =>
                  void runAction(
                    () => updateBayCount(selectedCenter.id, bayCount),
                    'Bay count updated.',
                  )
                }
              >
                Set count
              </Button>
            </div>
            <div className="mt-5 flex gap-3">
              <input
                value={newBayName}
                onChange={(event) => setNewBayName(event.target.value)}
                placeholder="Optional bay name"
                className="min-h-11 flex-1 rounded-lg border border-slate-300 px-3"
              />
              <Button
                type="button"
                variant="secondary"
                isLoading={isSubmitting}
                onClick={() =>
                  void runAction(
                    () =>
                      addWashBay(selectedCenter.id, newBayName === '' ? {} : { name: newBayName }),
                    'Wash bay added.',
                  )
                }
              >
                Add bay
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <h2 className="text-lg font-bold text-navy-950">Services and pricing</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <input
                value={newServiceName}
                onChange={(event) => setNewServiceName(event.target.value)}
                placeholder="Service name"
                className="min-h-11 min-w-60 rounded-lg border border-slate-300 px-3"
              />
              <Button
                type="button"
                isLoading={isSubmitting}
                onClick={() =>
                  void runAction(
                    () =>
                      createOwnerService(selectedCenter.id, {
                        name: newServiceName,
                      }),
                    'Service created.',
                  )
                }
              >
                Add service
              </Button>
            </div>

            {servicesState.isLoading && <LoadingSkeleton lines={3} />}
            {servicesState.data !== null && (
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {servicesState.data.map((service) => (
                  <article key={service.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-navy-950">{service.name}</h3>
                      <StatusBadge status={service.status} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedServiceId(service.id)}
                      className="mt-3 text-sm font-semibold text-teal-700"
                    >
                      Configure pricing
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(
                          () =>
                            updateOwnerServiceStatus(
                              selectedCenter.id,
                              service.id,
                              service.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                            ),
                          'Service status updated.',
                        )
                      }
                      className="ml-4 text-sm font-semibold text-slate-600"
                    >
                      {service.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                  </article>
                ))}
              </div>
            )}

            {selectedServiceId !== null && (
              <div className="mt-6 rounded-xl bg-slate-50 p-5">
                <h3 className="font-semibold text-navy-950">Category pricing</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {pricing.map((item, index) => (
                    <div key={item.vehicleCategory} className="rounded-lg bg-white p-3">
                      <p className="text-xs font-semibold text-slate-500">
                        {item.vehicleCategory.replaceAll('_', ' ')}
                      </p>
                      <label className="mt-2 block text-xs text-slate-600">
                        Price
                        <input
                          type="number"
                          value={item.price}
                          onChange={(event) =>
                            setPricing((current) =>
                              current.map((entry, entryIndex) =>
                                entryIndex === index
                                  ? { ...entry, price: Number(event.target.value) }
                                  : entry,
                              ),
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2"
                        />
                      </label>
                      <label className="mt-2 block text-xs text-slate-600">
                        Duration (minutes)
                        <input
                          type="number"
                          value={item.durationMinutes}
                          onChange={(event) =>
                            setPricing((current) =>
                              current.map((entry, entryIndex) =>
                                entryIndex === index
                                  ? {
                                      ...entry,
                                      durationMinutes: Number(event.target.value),
                                    }
                                  : entry,
                              ),
                            )
                          }
                          className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2"
                        />
                      </label>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  isLoading={isSubmitting}
                  onClick={() =>
                    void runAction(
                      () => updateServicePricing(selectedCenter.id, selectedServiceId, pricing),
                      'Service pricing updated.',
                    )
                  }
                  className="mt-5"
                >
                  Save pricing
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
