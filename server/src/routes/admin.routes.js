import { Router } from 'express'
import { createAdminController } from '../controllers/admin.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { authorize } from '../middleware/role.middleware.js'
import { validateRequest } from '../middleware/validate.middleware.js'
import { adminService } from '../services/admin.service.js'
import {
  organisationIdSchema,
  organisationListQuerySchema,
  verifyOrganisationSchema,
} from '../validators/organisation.validator.js'
import { userIdSchema, userListQuerySchema, userStatusSchema } from '../validators/admin.validator.js'
import { adminDonationListQuerySchema } from '../validators/donation.validator.js'
import { createDonationService } from '../services/donation.service.js'

export function createAdminRouter({
  service = adminService,
  authenticateMiddleware = authenticate,
  donationService,
} = {}) {
  const router = Router()
  const controller = createAdminController(service)

  router.use(authenticateMiddleware, authorize('ADMIN'))
  router.get('/stats', controller.statistics)
  router.get(
    '/donations',
    validateRequest(adminDonationListQuerySchema, 'query'),
    async (request, response) => {
      const service = donationService || createDonationService(request.app.locals.prismaClient)
      const result = await service.listAdmin(request.validatedQuery)
      response.json({ success: true, ...result })
    },
  )
  router.get(
    '/organisations',
    validateRequest(organisationListQuerySchema, 'query'),
    controller.listOrganisations,
  )
  router.patch(
    '/organisations/:id/verify',
    validateRequest(organisationIdSchema, 'params', 'validatedParams'),
    validateRequest(verifyOrganisationSchema),
    controller.verifyOrganisation,
  )
  router.get('/users', validateRequest(userListQuerySchema, 'query'), controller.listUsers)
  router.patch(
    '/users/:id/status',
    validateRequest(userIdSchema, 'params', 'validatedParams'),
    validateRequest(userStatusSchema),
    controller.updateUserStatus,
  )

  return router
}

export default createAdminRouter
