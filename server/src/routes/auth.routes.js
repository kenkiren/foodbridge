import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { authService } from '../services/auth.service.js'
import { createAuthController } from '../controllers/auth.controller.js'
import { createAuthenticate } from '../middleware/auth.middleware.js'
import { HttpError } from '../middleware/error.middleware.js'
import { loginSchema, registerSchema } from '../validators/auth.validator.js'

function createLimiter(max) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(new HttpError(429, 'Too many attempts. Please try again later.'))
    },
  })
}

function validate(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body)
    if (!result.success) return next(result.error)
    request.body = result.data
    return next()
  }
}

export function createAuthRouter({
  service = authService,
  authenticateMiddleware,
  registerLimit = 5,
  loginLimit = 5,
} = {}) {
  const router = Router()
  const controller = createAuthController(service)
  const authenticateRequest = authenticateMiddleware || createAuthenticate()

  router.post('/register', createLimiter(registerLimit), validate(registerSchema), controller.register)
  router.post('/login', createLimiter(loginLimit), validate(loginSchema), controller.login)
  router.post('/logout', controller.logout)
  router.get('/me', authenticateRequest, controller.me)

  return router
}

export default createAuthRouter
