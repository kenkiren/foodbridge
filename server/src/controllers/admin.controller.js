import { adminService } from '../services/admin.service.js'

export function createAdminController(service = adminService) {
  return {
    listOrganisations: async (request, response) => {
      const result = await service.listOrganisations(request.validatedQuery)
      response.json({ success: true, ...result })
    },
    verifyOrganisation: async (request, response) => {
      const organisation = await service.reviewOrganisation(
        request.validatedParams.id,
        request.validatedBody,
        request.user.id,
      )
      response.json({ success: true, message: 'Organisation review saved', organisation })
    },
    listUsers: async (request, response) => {
      const result = await service.listUsers(request.validatedQuery)
      response.json({ success: true, ...result })
    },
    updateUserStatus: async (request, response) => {
      const user = await service.updateUserStatus(
        request.validatedParams.id,
        request.validatedBody.isActive,
        request.user.id,
      )
      response.json({ success: true, message: 'Account status updated', user })
    },
    statistics: async (_request, response) => {
      const statistics = await service.getStatistics()
      response.json({ success: true, statistics })
    },
  }
}
