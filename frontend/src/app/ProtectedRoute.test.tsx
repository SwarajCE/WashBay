import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { AuthContext, type AuthContextValue } from '../context/auth-context'
import { ProtectedRoute } from './ProtectedRoute'

const testUser = {
  id: 1,
  email: 'customer@washbay.test',
  name: 'Customer',
  phone: null,
  role: 'CUSTOMER',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as const

const authValue: AuthContextValue = {
  user: testUser,
  accessToken: 'test-token',
  isAuthenticated: true,
  login: () => Promise.resolve(testUser),
  register: () => Promise.resolve(testUser),
  logout: () => undefined,
}

describe('ProtectedRoute', () => {
  it('allows an authenticated user with the required role', () => {
    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={['/customer/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
              <Route path="/customer/dashboard" element={<p>Customer area</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('Customer area')).toBeInTheDocument()
  })

  it('redirects a wrong-role user to their role home', () => {
    render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin/dashboard" element={<p>Admin area</p>} />
            </Route>
            <Route path="/customer/dashboard" element={<p>Customer home</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('Customer home')).toBeInTheDocument()
  })
})
