import { useState } from 'react'
import { Link } from 'react-router-dom'

import { RegistrationForm } from '../components/RegistrationForm'

export function RegistrationPage() {
  const [role, setRole] = useState<'CUSTOMER' | 'CENTER_OWNER'>('CUSTOMER')

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">
          Join WashBay
        </p>
        <h1 className="mt-2 text-3xl font-bold text-navy-950">Create your account</h1>
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setRole('CUSTOMER')}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              role === 'CUSTOMER' ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Customer
          </button>
          <button
            type="button"
            onClick={() => setRole('CENTER_OWNER')}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              role === 'CENTER_OWNER' ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-600'
            }`}
          >
            Center owner
          </button>
        </div>
        <div className="mt-8">
          <RegistrationForm role={role} />
        </div>
        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-teal-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
