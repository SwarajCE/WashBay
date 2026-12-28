import { Building2, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Pagination } from '../../../components/ui/Pagination'
import { useAsync } from '../../../hooks/useAsync'
import { listPublicCenters, type PublicCenterQuery } from '../../../services/centers'
import { CenterCard } from '../components/CenterCard'

export function CentersPage() {
  const [query, setQuery] = useState<PublicCenterQuery>({
    page: 1,
    limit: 9,
    sort: 'name_asc',
  })
  const loader = useMemo(() => () => listPublicCenters(query), [query])
  const { data, error, isLoading, reload } = useAsync(loader, [query])

  const updateQuery = (updates: Partial<PublicCenterQuery>) => {
    setQuery((current) => {
      const next = { ...current, page: 1 }
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined) {
          delete next[key as keyof PublicCenterQuery]
        } else {
          Object.assign(next, { [key]: value })
        }
      }
      return next
    })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="Find a wash"
        title="Washing centers"
        description="Search active centers by location, service, vehicle type, and operating time."
      />

      <div className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2 lg:grid-cols-5">
        <label className="relative lg:col-span-2">
          <span className="sr-only">Search center name</span>
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            placeholder="Search centers"
            defaultValue={query.search ?? ''}
            onChange={(event) =>
              updateQuery(event.target.value === '' ? {} : { search: event.target.value })
            }
            className="min-h-11 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm"
          />
        </label>
        <input
          type="text"
          placeholder="City or location"
          defaultValue={query.location ?? ''}
          onChange={(event) =>
            updateQuery(event.target.value === '' ? {} : { location: event.target.value })
          }
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
        />
        <select
          value={query.vehicleCategory ?? ''}
          onChange={(event) =>
            updateQuery(event.target.value === '' ? {} : { vehicleCategory: event.target.value })
          }
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="">All vehicle types</option>
          <option value="TWO_WHEELER">2W</option>
          <option value="THREE_WHEELER">3W</option>
          <option value="FOUR_WHEELER">4W</option>
        </select>
        <select
          value={query.sort ?? 'name_asc'}
          onChange={(event) =>
            updateQuery({
              sort: event.target.value as NonNullable<PublicCenterQuery['sort']>,
            })
          }
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="name_asc">Name A-Z</option>
          <option value="name_desc">Name Z-A</option>
          <option value="price_asc">Lowest price</option>
          <option value="price_desc">Highest price</option>
        </select>
      </div>

      <div className="mt-8">
        {isLoading && <LoadingSkeleton lines={6} />}
        {error !== null && <ErrorState message={error} onRetry={reload} />}
        {!isLoading && error === null && data !== null && data.items.length === 0 && (
          <EmptyState
            icon={Building2}
            title="No centers found"
            message="Try changing your search or vehicle filters."
          />
        )}
        {!isLoading && error === null && data !== null && data.items.length > 0 && (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((center) => (
                <CenterCard key={center.id} center={center} />
              ))}
            </div>
            <div className="mt-8">
              <Pagination
                page={data.pagination.page}
                totalPages={data.pagination.totalPages}
                onPageChange={(page) => setQuery((current) => ({ ...current, page }))}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
