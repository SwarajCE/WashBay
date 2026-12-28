declare module 'express-serve-static-core' {
  interface Request {
    correlationId: string
    startTime?: number
    authenticatedUser?: {
      id: number
      email: string
      role: 'CUSTOMER' | 'CENTER_OWNER' | 'ADMIN'
    }
  }
}

export {}
