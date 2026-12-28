import cors from 'cors'
import express from 'express'
import helmet from 'helmet'

import { env } from './config/env.js'
import { correlationId } from './middleware/correlation-id.js'
import { errorHandler } from './middleware/error-handler.js'
import { notFound } from './middleware/not-found.js'
import { requestLogger } from './middleware/request-logger.js'
import { apiRouter } from './routes/index.js'
import { ApplicationError } from './utils/application-error.js'
import { HttpStatus } from './utils/http-status.js'

export const app = express()

app.use(correlationId)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'same-origin' },
  }),
)
app.use(
  cors({
    origin: (origin, callback) => {
      if (origin === undefined || origin === env.FRONTEND_URL) {
        callback(null, true)
        return
      }

      callback(
        new ApplicationError(
          HttpStatus.FORBIDDEN,
          'FORBIDDEN_ORIGIN',
          'The request origin is not allowed.',
        ),
        false,
      )
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Correlation-ID'],
    optionsSuccessStatus: 204,
    maxAge: 600,
  }),
)
app.use(express.json({ limit: env.REQUEST_BODY_LIMIT }))
app.use(requestLogger)

app.use('/api/v1', apiRouter)

app.use(notFound)
app.use(errorHandler)
