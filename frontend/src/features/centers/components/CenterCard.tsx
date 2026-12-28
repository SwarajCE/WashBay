import { MapPin, Phone, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { PublicCenter } from '../../../types/center'

interface CenterCardProps {
  center: PublicCenter
}

export function CenterCard({ center }: CenterCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy-950">{center.name}</h2>
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-600">
            <MapPin className="h-4 w-4" />
            {center.city}, {center.state}
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
          {center.activeBayCount} active bays
        </span>
      </div>
      <p className="mt-4 line-clamp-2 text-sm text-slate-600">{center.description}</p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-600">
        {center.phone !== null && (
          <span className="flex items-center gap-1">
            <Phone className="h-4 w-4" />
            {center.phone}
          </span>
        )}
        {center.minimumPrice !== null && (
          <span className="flex items-center gap-1">
            <Star className="h-4 w-4 text-amber-500" />
            From ₹{center.minimumPrice}
          </span>
        )}
      </div>
      <div className="mt-5 flex items-center justify-between">
        <span className="text-sm text-slate-500">
          {center.services.length} active service{center.services.length === 1 ? '' : 's'}
        </span>
        <Link
          to={`/centers/${center.id}`}
          className="rounded-lg bg-navy-950 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
        >
          View center
        </Link>
      </div>
    </article>
  )
}
