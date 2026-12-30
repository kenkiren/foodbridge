import { donationService } from '../services/donation.service.js'

export function createDonationController(service = donationService) {
  return {
    create: async (request, response) => {
      const donation = await service.create(request.user, request.validatedBody)
      response.status(201).json({ success: true, donation })
    },
    discover: async (request, response) => {
      const result = await service.discover(request.validatedQuery)
      response.json({ success: true, ...result })
    },
    mine: async (request, response) => {
      const donations = await service.listMine(request.user)
      response.json({ success: true, donations })
    },
    getById: async (request, response) => {
      const donation = await service.getById(request.user, request.validatedParams.id)
      response.json({ success: true, donation })
    },
    update: async (request, response) => {
      const donation = await service.update(
        request.user,
        request.validatedParams.id,
        request.validatedBody,
      )
      response.json({ success: true, message: 'Donation updated', donation })
    },
    cancel: async (request, response) => {
      const donation = await service.cancel(
        request.user,
        request.validatedParams.id,
      )
      response.json({ success: true, message: 'Donation cancelled', donation })
    },
  }
}
