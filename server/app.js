import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import prisma from './src/config/db.js'
import { createAuthRouter } from './src/routes/auth.routes.js'
import { createAuthService } from './src/services/auth.service.js'
import { createAuthenticate } from './src/middleware/auth.middleware.js'
import { createCsrfProtection } from './src/middleware/csrf.middleware.js'
import { errorMiddleware } from './src/middleware/error.middleware.js'
import { createOrganisationRouter } from './src/routes/organisation.routes.js'
import { createAdminRouter } from './src/routes/admin.routes.js'
import { createOrganisationService } from './src/services/organisation.service.js'
import { createAdminService } from './src/services/admin.service.js'
import { createDonationRouter } from './src/routes/donation.routes.js'
import { createDonationService } from './src/services/donation.service.js'

export function createApp({
  prismaClient = prisma,
  registerLimit,
  loginLimit,
  allowedOrigins,
} = {}) {
  const app = express()

  app.use(helmet())
  app.use(morgan('dev'))
  app.use(express.json())
  app.use(cookieParser())
  app.use(createCsrfProtection(allowedOrigins))

  app.get('/api/health', (_request, response) => {
    response.json({ success: true, message: 'FoodBridge API is healthy' })
  })

  app.get('/api/health/db', async (_request, response) => {
    try {
      await prismaClient.$queryRaw`SELECT 1`
      response.json({ success: true, message: 'Database connection is healthy' })
    } catch (_error) {
      response.status(503).json({
        success: false,
        message: 'Database connection is unavailable',
      })
    }
  })

  app.use(
    '/api/auth',
    createAuthRouter({
      service: createAuthService(prismaClient),
      authenticateMiddleware: createAuthenticate(prismaClient),
      registerLimit,
      loginLimit,
    }),
  )
  app.use(
    '/api/organisations',
    createOrganisationRouter({
      service: createOrganisationService(prismaClient),
      authenticateMiddleware: createAuthenticate(prismaClient),
    }),
  )
  app.use(
    '/api/admin',
    createAdminRouter({
      service: createAdminService(prismaClient),
      donationService: createDonationService(prismaClient),
      authenticateMiddleware: createAuthenticate(prismaClient),
    }),
  )
  app.use(
    '/api/donations',
    createDonationRouter({
      service: createDonationService(prismaClient),
      authenticateMiddleware: createAuthenticate(prismaClient),
    }),
  )

  app.use(errorMiddleware)
  return app
}

const app = createApp()

export default app
