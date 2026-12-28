import { createContext } from 'react'

import type { AuthUser, LoginInput, RegisterInput } from '../types/auth'

export interface AuthContextValue {
  user: AuthUser | null
  accessToken: string | null
  isAuthenticated: boolean
  login: (input: LoginInput) => Promise<AuthUser>
  register: (role: 'CUSTOMER' | 'CENTER_OWNER', input: RegisterInput) => Promise<AuthUser>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
