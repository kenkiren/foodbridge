import { organisationService } from '../services/organisation.service.js'

export function createOrganisationController(service = organisationService) {
  return {
    getMine: async (request, response) => {
      const organisation = await service.getMine(request.user)
      response.json({ success: true, organisation })
    },
    updateMine: async (request, response) => {
      const organisation = await service.updateMine(request.user, request.validatedBody)
      response.json({ success: true, message: 'Organisation profile updated', organisation })
    },
    resubmit: async (request, response) => {
      const organisation = await service.resubmit(request.user)
      response.json({ success: true, message: 'Organisation resubmitted for verification', organisation })
    },
  }
}
