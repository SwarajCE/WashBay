import { Outlet } from 'react-router-dom'

import { ResponsiveNavigation } from '../components/navigation/ResponsiveNavigation'
import { useAuth } from '../hooks/useAuth'

export function DashboardLayout() {
  const { user } = useAuth()

  if (user === null) {
    return null
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ResponsiveNavigation role={user.role} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
