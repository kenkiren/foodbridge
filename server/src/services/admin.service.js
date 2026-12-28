import prisma from '../config/db.js'
import { HttpError } from '../middleware/error.middleware.js'

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
}

export function createAdminService(prismaClient = prisma) {
  return {
    async listOrganisations({ page, limit, search, role, verificationStatus }) {
      const where = {
        ...(role ? { user: { role } } : {}),
        ...(verificationStatus ? { verificationStatus } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { city: { contains: search, mode: 'insensitive' } },
                { user: { name: { contains: search, mode: 'insensitive' } } },
                { user: { email: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      }
      const [items, total] = await prismaClient.$transaction([
        prismaClient.organisation.findMany({
          where,
          include: {
            user: { select: safeUserSelect },
            reviewedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prismaClient.organisation.count({ where }),
      ])
      return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
    },

    async reviewOrganisation(id, input, adminId) {
      return prismaClient.$transaction(async (transaction) => {
        const current = await transaction.organisation.findUnique({ where: { id } })
        if (!current) throw new HttpError(404, 'Organisation not found')
        if (current.verificationStatus !== 'PENDING') {
          throw new HttpError(409, 'Only pending organisations can be reviewed')
        }
        if (current.updatedAt.getTime() !== new Date(input.expectedUpdatedAt).getTime()) {
          throw new HttpError(409, 'Organisation profile changed; refresh before reviewing')
        }

        const result = await transaction.organisation.updateMany({
          where: {
            id,
            verificationStatus: 'PENDING',
            updatedAt: current.updatedAt,
          },
          data: {
            verificationStatus: input.decision,
            verificationNote: input.decision === 'REJECTED' ? input.reason : null,
            reviewedAt: new Date(),
            reviewedById: adminId,
          },
        })
        if (result.count !== 1) {
          throw new HttpError(409, 'Organisation profile changed; refresh before reviewing')
        }

        return transaction.organisation.findUnique({
          where: { id },
          include: {
            user: { select: safeUserSelect },
            reviewedBy: { select: { id: true, name: true, email: true } },
          },
        })
      })
    },

    async listUsers({ page, limit, search, role, isActive }) {
      const where = {
        ...(role ? { role } : {}),
        ...(isActive === undefined ? {} : { isActive }),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      }
      const [items, total] = await prismaClient.$transaction([
        prismaClient.user.findMany({
          where,
          select: safeUserSelect,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prismaClient.user.count({ where }),
      ])
      return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } }
    },

    async updateUserStatus(id, isActive, adminId) {
      if (id === adminId) throw new HttpError(403, 'Administrators cannot change their own status')

      const target = await prismaClient.user.findUnique({
        where: { id },
        select: { id: true, role: true, isActive: true },
      })
      if (!target) throw new HttpError(404, 'User not found')
      if (target.role === 'ADMIN') {
        throw new HttpError(403, 'Administrator accounts cannot be changed here')
      }
      if (target.isActive === isActive) {
        throw new HttpError(409, 'Account already has the requested status')
      }

      const result = await prismaClient.user.updateMany({
        where: { id, role: { not: 'ADMIN' }, isActive: target.isActive },
        data: { isActive },
      })
      if (result.count !== 1) {
        throw new HttpError(409, 'User status changed; refresh before trying again')
      }

      return prismaClient.user.findUnique({ where: { id }, select: safeUserSelect })
    },

    async getStatistics() {
      const [totalUsers, donorOrganisations, ngoOrganisations, volunteers, pendingOrganisations] =
        await Promise.all([
          prismaClient.user.count(),
          prismaClient.organisation.count({ where: { user: { role: 'DONOR' } } }),
          prismaClient.organisation.count({ where: { user: { role: 'NGO' } } }),
          prismaClient.user.count({ where: { role: 'VOLUNTEER' } }),
          prismaClient.organisation.count({ where: { verificationStatus: 'PENDING' } }),
        ])
      return { totalUsers, donorOrganisations, ngoOrganisations, volunteers, pendingOrganisations }
    },
  }
}

export const adminService = createAdminService()
