import express, { Router } from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'

import { app } from '../src/app.js'
import { createAuthRateLimiter } from '../src/middleware/auth-rate-limit.js'
import { correlationId } from '../src/middleware/correlation-id.js'
import { errorHandler } from '../src/middleware/error-handler.js'
import { notFound } from '../src/middleware/not-found.js'
import { sendSuccess } from '../src/utils/api-response.js'

function createRateLimitTestApp() {
  const testApp = express()
  const testRouter = Router()

  testRouter.post(
    '/login',
    createAuthRateLimiter({ windowMs: 60_000, limit: 2 }),
    (_request, response) => {
      sendSuccess(response, { allowed: true }, 'test-correlation-id')
    },
  )

  testApp.use(correlationId)
  testApp.use(express.json())
  testApp.use('/auth', testRouter)
  testApp.use(notFound)
  testApp.use(errorHandler)

  return testApp
}

describe('backend security middleware', () => {
  it('allows the configured frontend origin', async () => {
    const response = await request(app)
      .options('/api/v1/auth/login')
      .set('Origin', 'http://localhost:5173')

    expect(response.status).toBe(204)
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  })

  it('rejects an unconfigured CORS origin', async () => {
    const response = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://untrusted.example')

    expect(response.status).toBe(403)
    expect(JSON.parse(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'FORBIDDEN_ORIGIN',
      },
    })
  })

  it('returns 429 after the authentication rate limit is exceeded', async () => {
    const testApp = createRateLimitTestApp()

    await request(testApp).post('/auth/login').send({})
    await request(testApp).post('/auth/login').send({})
    const limitedResponse = await request(testApp).post('/auth/login').send({})

    expect(limitedResponse.status).toBe(429)
    expect(JSON.parse(limitedResponse.text)).toMatchObject({
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
      },
    })
  })

  it('rejects request bodies larger than the configured limit', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(`{"email":"${'x'.repeat(1_100_000)}"}`)

    expect(response.status).toBe(413)
    expect(JSON.parse(response.text)).toMatchObject({
      success: false,
      error: {
        code: 'REQUEST_TOO_LARGE',
      },
    })
  })
})
