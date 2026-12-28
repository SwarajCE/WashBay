import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useAuth } from '../../../hooks/useAuth'
import type { UserRole } from '../../../types/auth'
import { LoginForm } from '../components/LoginForm'

const roleHome: Record<UserRole, string> = {
  CUSTOMER: '/customer/dashboard',
  CENTER_OWNER: '/owner/dashboard',
  ADMIN: '/admin/dashboard',
}

export function LoginPage() {
  const { isAuthenticated, user } = useAuth()
  const navigate = useNavigate()

  if (isAuthenticated && user !== null) {
    return <Navigate to={roleHome[user.role]} replace />
  }

  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-16 sm:px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
          Welcome back
        </p>
        <h1 className="mt-2 text-2xl font-bold text-navy-950">Sign in to WashBay</h1>
        <p className="mt-2 text-sm text-slate-600">
          Use your customer, center-owner, or administrator account.
        </p>
        <div className="mt-8">
          <LoginForm />
        </div>
        <p className="mt-5 text-center text-sm text-slate-600">
          New to WashBay?{' '}
          <Link to="/register" className="font-semibold text-teal-700">
            Create an account
          </Link>
        </p>
        <button
          type="button"
          onClick={() => {
            void navigate('/')
          }}
          className="mt-5 w-full text-sm font-medium text-slate-600 hover:text-navy-950"
        >
          Back to WashBay
        </button>
      </div>
    </div>
  )
}
