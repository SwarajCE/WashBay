import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <Compass className="mx-auto h-10 w-10 text-teal-600" />
      <h1 className="mt-5 text-3xl font-bold text-navy-950">Page not found</h1>
      <p className="mt-3 text-slate-600">The requested WashBay page does not exist.</p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-navy-950 px-5 py-3 text-sm font-semibold text-white"
      >
        Return home
      </Link>
    </div>
  )
}
