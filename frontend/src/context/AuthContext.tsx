import { type ReactNode, useEffect, useMemo, useState } from 'react'

import { login as loginRequest, register as registerRequest } from '../services/auth'
import { clearStoredAuth, getStoredAuth, setStoredAuth } from '../services/storage'
import { AuthContext, type AuthContextValue } from './auth-context'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuth] = useState(() => getStoredAuth())

  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredAuth()
      setAuth(null)
    }

    window.addEventListener('washbay:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('washbay:unauthorized', handleUnauthorized)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: auth?.user ?? null,
      accessToken: auth?.accessToken ?? null,
      isAuthenticated: auth !== null,
      login: async (input) => {
        const result = await loginRequest(input)
        setStoredAuth(result)
        setAuth(result)
        return result.user
      },
      register: async (role, input) => registerRequest(role, input),
      logout: () => {
        clearStoredAuth()
        setAuth(null)
      },
    }),
    [auth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
