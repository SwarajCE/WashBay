import type { ReactNode } from 'react'

import { ToastContainer } from '../components/ui/ToastContainer'
import { AuthProvider } from '../context/AuthContext'
import { ToastProvider } from '../context/ToastContext'

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <AuthProvider>
      <ToastProvider>
        {children}
        <ToastContainer />
      </ToastProvider>
    </AuthProvider>
  )
}
