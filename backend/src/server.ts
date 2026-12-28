import type { Server } from 'node:http'

import { app } from './app.js'
import { prisma } from './config/database.js'
import { env } from './config/env.js'

let server: Server | undefined

async function startServer(): Promise<void> {
  try {
    await prisma.$connect()
    server = app.listen(env.PORT, () => {
      console.log(`WashBay backend listening on port ${env.PORT}`)
    })
  } catch (error: unknown) {
    console.error('Database connection failed during startup.', error)
    process.exitCode = 1
  }
}

async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect()
    console.log('Graceful shutdown completed.')
  } catch (disconnectError: unknown) {
    console.error('Database shutdown failed.', disconnectError)
    process.exitCode = 1
  }
}

function shutdown(signal: string): void {
  if (shutdownStarted || server === undefined) {
    return
  }
  shutdownStarted = true

  console.log(`Received ${signal}. Starting graceful shutdown.`)

  const timeout = setTimeout(() => {
    console.error('Graceful shutdown timed out. Forcing exit.')
    process.exit(1)
  }, env.SHUTDOWN_TIMEOUT_MS)

  server.close((error) => {
    clearTimeout(timeout)

    if (error) {
      console.error('HTTP server shutdown failed.', error)
      process.exitCode = 1
    }

    void disconnectDatabase()
  })
}

let shutdownStarted = false

void startServer()

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
