import axios from 'axios'

import { env } from '../config/env'
import { getStoredAuth } from '../services/storage'

export const apiClient = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const storedAuth = getStoredAuth()

  if (storedAuth !== null) {
    config.headers.set('Authorization', `Bearer ${storedAuth.accessToken}`)
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      window.dispatchEvent(new Event('washbay:unauthorized'))
    }

    return Promise.reject(error instanceof Error ? error : new Error('Unexpected API failure.'))
  },
)
