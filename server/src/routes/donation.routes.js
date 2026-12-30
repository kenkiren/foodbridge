import { Router } from 'express'
import { authenticate } from '../middleware/auth.middleware.js'
import { authorize } from '../middleware/role.middleware.js'
import { validateRequest } from '../middleware/validate.middleware.js'
import { createDonationController } from '../controllers/donation.controller.js'
import { donationService } from '../services/donation.service.js'
import {
  createDonationSchema,
  updateDonationSchema,
  donationIdSchema,
  donationListQuerySchema,
} from '../validators/donation.validator.js'

export function createDonationRouter({
  service = donationService,
  authenticateMiddleware = authenticate,
} = {}) {
  const router = Router()
  const controller = createDonationController(service)

  router.use(authenticateMiddleware)

  router.post(
    '/',
    authorize('DONOR'),
    validateRequest(createDonationSchema),
    controller.create,
  )
  router.get(
    '/',
    authorize('NGO', 'ADMIN'),
    validateRequest(donationListQuerySchema, 'query'),
    controller.discover,
  )
  router.get('/mine', authorize('DONOR'), controller.mine)
  router.get(
    '/:id',
    authorize('DONOR', 'NGO', 'ADMIN'),
    validateRequest(donationIdSchema, 'params', 'validatedParams'),
    controller.getById,
  )
  router.patch(
    '/:id',
    authorize('DONOR'),
    validateRequest(donationIdSchema, 'params', 'validatedParams'),
    validateRequest(updateDonationSchema),
    controller.update,
  )
  router.patch(
    '/:id/cancel',
    authorize('DONOR'),
    validateRequest(donationIdSchema, 'params', 'validatedParams'),
    controller.cancel,
  )

  return router
}

export default createDonationRouter
