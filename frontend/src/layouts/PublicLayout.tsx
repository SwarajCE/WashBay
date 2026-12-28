import { Outlet } from 'react-router-dom'

import { ResponsiveNavigation } from '../components/navigation/ResponsiveNavigation'

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ResponsiveNavigation />
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
        WashBay · Book. Wash. Drive.
      </footer>
    </div>
  )
}
