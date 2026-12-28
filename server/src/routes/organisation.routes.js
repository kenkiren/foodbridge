import { Router } from 'express'
import { createOrganisationController } from '../controllers/organisation.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { authorize } from '../middleware/role.middleware.js'
import { validateRequest } from '../middleware/validate.middleware.js'
import { organisationService } from '../services/organisation.service.js'
import { updateOrganisationSchema } from '../validators/organisation.validator.js'

export function createOrganisationRouter({
  service = organisationService,
  authenticateMiddleware = authenticate,
} = {}) {
  const router = Router()
  const controller = createOrganisationController(service)

  router.use(authenticateMiddleware, authorize('DONOR', 'NGO'))
  router.get('/me', controller.getMine)
  router.patch('/me', validateRequest(updateOrganisationSchema), controller.updateMine)
  router.post('/me/resubmit', controller.resubmit)

  return router
}

export default createOrganisationRouter
