import prisma from '../config/db.js'
import { HttpError } from '../middleware/error.middleware.js'

const materialFields = ['name', 'phone', 'address', 'city', 'latitude', 'longitude']

function isMaterialChange(organisation, changes) {
  return materialFields.some(
    (field) => Object.hasOwn(changes, field) && organisation[field] !== changes[field],
  )
}

function clearReview() {
  return {
    verificationStatus: 'PENDING',
    verificationNote: null,
    reviewedAt: null,
    reviewedById: null,
  }
}

async function findMine(prismaClient, user) {
  const organisation = await prismaClient.organisation.findUnique({
    where: { userId: user.id },
  })
  if (!organisation) throw new HttpError(404, 'Organisation profile not found')
  return organisation
}

export function createOrganisationService(prismaClient = prisma) {
  return {
    async getMine(user) {
      return findMine(prismaClient, user)
    },

    async updateMine(user, changes) {
      return prismaClient.$transaction(async (transaction) => {
        const current = await findMine(transaction, user)
        const resetReview =
          current.verificationStatus === 'VERIFIED' && isMaterialChange(current, changes)
        const result = await transaction.organisation.updateMany({
          where: { id: current.id, userId: user.id, updatedAt: current.updatedAt },
          data: {
            ...changes,
            ...(resetReview ? clearReview() : {}),
          },
        })
        if (result.count !== 1) {
          throw new HttpError(409, 'Organisation profile changed; refresh before saving')
        }
        return transaction.organisation.findUnique({ where: { id: current.id } })
      })
    },

    async resubmit(user) {
      return prismaClient.$transaction(async (transaction) => {
        const current = await findMine(transaction, user)
        if (current.verificationStatus !== 'REJECTED') {
          throw new HttpError(409, 'Only rejected organisations can be resubmitted')
        }
        const result = await transaction.organisation.updateMany({
          where: {
            id: current.id,
            userId: user.id,
            verificationStatus: 'REJECTED',
            updatedAt: current.updatedAt,
          },
          data: clearReview(),
        })
        if (result.count !== 1) {
          throw new HttpError(409, 'Organisation profile changed; refresh before resubmitting')
        }
        return transaction.organisation.findUnique({ where: { id: current.id } })
      })
    },
  }
}

export const organisationService = createOrganisationService()
