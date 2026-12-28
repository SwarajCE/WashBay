import { z } from 'zod'

import { type AuthUser, authUserSchema } from '../types/auth'

const storedAuthSchema = z.object({
  accessToken: z.string().min(1),
  user: authUserSchema,
})

export interface StoredAuth {
  accessToken: string
  user: AuthUser
}

const storageKey = 'washbay.auth'

export function getStoredAuth(): StoredAuth | null {
  const storedValue = sessionStorage.getItem(storageKey)

  if (storedValue === null) {
    return null
  }

  try {
    return storedAuthSchema.parse(JSON.parse(storedValue))
  } catch {
    sessionStorage.removeItem(storageKey)
    return null
  }
}

export function setStoredAuth(auth: StoredAuth): void {
  sessionStorage.setItem(storageKey, JSON.stringify(auth))
}

export function clearStoredAuth(): void {
  sessionStorage.removeItem(storageKey)
}
