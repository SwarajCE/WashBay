import { prisma } from '../config/database.js'
import { env } from '../config/env.js'

export interface HealthStatus {
  status: 'ok'
  application: 'washbay-backend'
  environment: 'development' | 'test' | 'production'
  database: 'connected'
  timestamp: string
}

export async function getHealthStatus(): Promise<HealthStatus> {
  const probe = 1
  await prisma.$queryRaw`SELECT ${probe} AS health_probe`

  return {
    status: 'ok',
    application: 'washbay-backend',
    environment: env.NODE_ENV,
    database: 'connected',
    timestamp: new Date().toISOString(),
  }
}
