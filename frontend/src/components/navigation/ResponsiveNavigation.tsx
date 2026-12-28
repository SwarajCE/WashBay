import { Menu, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { useAuth } from '../../hooks/useAuth'
import type { UserRole } from '../../types/auth'

interface ResponsiveNavigationProps {
  role?: UserRole
}

const roleLinks: Record<UserRole, Array<{ label: string; to: string }>> = {
  CUSTOMER: [
    { label: 'Dashboard', to: '/customer/dashboard' },
    { label: 'Find a Wash', to: '/centers' },
  ],
  CENTER_OWNER: [
    { label: 'Dashboard', to: '/owner/dashboard' },
    { label: 'Centers', to: '/owner/centers' },
    { label: 'Bookings', to: '/owner/bookings' },
  ],
  ADMIN: [
    { label: 'Dashboard', to: '/admin/dashboard' },
    { label: 'Manage', to: '/admin/manage' },
  ],
}

export function ResponsiveNavigation({ role }: ResponsiveNavigationProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { isAuthenticated, logout, user } = useAuth()
  const effectiveRole = role ?? user?.role

  const publicLinks = [
    { label: 'Centers', to: '/centers' },
    { label: 'About', to: '/#about' },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold text-navy-950">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal-600 text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <span>
            WashBay
            <span className="block text-xs font-normal text-slate-500">Book. Wash. Drive.</span>
          </span>
        </Link>

        <button
          type="button"
          aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
          onClick={() => setIsOpen((current) => !current)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <nav className="hidden items-center gap-6 md:flex">
          {!isAuthenticated &&
            publicLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `text-sm font-medium ${isActive ? 'text-teal-700' : 'text-slate-600 hover:text-navy-950'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          {effectiveRole !== undefined &&
            roleLinks[effectiveRole].map((link) => (
              <NavLink key={link.to} to={link.to} className="text-sm font-semibold text-navy-950">
                {link.label}
              </NavLink>
            ))}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="rounded-lg bg-navy-950 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
            >
              Sign out
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-navy-950 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>

      {isOpen && (
        <nav className="border-t border-slate-200 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {!isAuthenticated &&
              publicLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  {link.label}
                </Link>
              ))}
            {effectiveRole !== undefined &&
              roleLinks[effectiveRole].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-navy-950 hover:bg-slate-100"
                >
                  {link.label}
                </Link>
              ))}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  logout()
                  setIsOpen(false)
                }}
                className="rounded-lg bg-navy-950 px-3 py-2 text-left text-sm font-semibold text-white"
              >
                Sign out
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="rounded-lg bg-navy-950 px-3 py-2 text-sm font-semibold text-white"
              >
                Sign in
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
