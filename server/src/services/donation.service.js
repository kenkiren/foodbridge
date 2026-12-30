import prisma from '../config/db.js'
import { HttpError } from '../middleware/error.middleware.js'
import { getDonationStatus, getOverdueUncollectedQuantity } from '../utils/donationStatus.js'

const donationInclude = {
  donorOrganisation: {
    select: {
      id: true,
      name: true,
      phone: true,
      address: true,
      city: true,
      userId: true,
      verificationStatus: true,
      user: {
        select: { id: true, isActive: true },
      },
    },
  },
  claims: {
    select: {
      id: true,
      quantity: true,
      status: true,
      delivery: {
        select: { status: true },
      },
    },
  },
}

function attachStatus(donation) {
  const status = getDonationStatus(donation)
  return {
    ...donation,
    status,
    overdueUncollectedQuantity: getOverdueUncollectedQuantity(donation),
  }
}

function toPublicDonation(donation) {
  const enriched = attachStatus(donation)
  return {
    id: enriched.id,
    title: enriched.title,
    description: enriched.description,
    foodType: enriched.foodType,
    totalQuantity: enriched.totalQuantity,
    availableQuantity: enriched.availableQuantity,
    imageUrl: enriched.imageUrl,
    pickupAddress: enriched.pickupAddress,
    latitude: enriched.latitude,
    longitude: enriched.longitude,
    preparedAt: enriched.preparedAt,
    pickupDeadline: enriched.pickupDeadline,
    cancelledAt: enriched.cancelledAt,
    createdAt: enriched.createdAt,
    updatedAt: enriched.updatedAt,
    status: enriched.status,
    overdueUncollectedQuantity: enriched.overdueUncollectedQuantity,
    donorOrganisation: {
      id: enriched.donorOrganisation.id,
      name: enriched.donorOrganisation.name,
      city: enriched.donorOrganisation.city,
    },
  }
}

export function createDonationService(prismaClient = prisma) {
  return {
    async create(user, input) {
      const organisation = await prismaClient.organisation.findUnique({
        where: { userId: user.id },
      })
      if (!organisation) throw new HttpError(404, 'Organisation profile not found')
      if (!user.isActive || !organisation) {
        throw new HttpError(403, 'An active donor organisation is required')
      }
      if (organisation.verificationStatus !== 'VERIFIED') {
        throw new HttpError(403, 'Only verified donor organisations can publish donations')
      }

      const { latitude, longitude, ...fields } = input
      const donation = await prismaClient.donation.create({
        data: {
          ...fields,
          availableQuantity: input.totalQuantity,
          preparedAt: new Date(input.preparedAt),
          pickupDeadline: new Date(input.pickupDeadline),
          latitude: latitude ?? organisation.latitude,
          longitude: longitude ?? organisation.longitude,
          pickupAddress: input.pickupAddress,
          donorOrganisationId: organisation.id,
        },
        include: donationInclude,
      })
      return attachStatus(donation)
    },

    async discover({ page, limit, search, foodType, city, minAvailable, sort }) {
      const now = new Date()
      const where = {
        cancelledAt: null,
        pickupDeadline: { gt: now },
        availableQuantity: {
          gt: minAvailable ? minAvailable - 1 : 0,
        },
        donorOrganisation: {
          is: {
            verificationStatus: 'VERIFIED',
            user: { is: { isActive: true } },
            ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
          },
        },
        ...(foodType ? { foodType } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      }

      const orderBy =
        sort === 'pickupDeadline'
          ? [{ pickupDeadline: 'asc' }, { createdAt: 'desc' }]
          : [{ createdAt: 'desc' }]
      const [items, total] = await prismaClient.$transaction([
        prismaClient.donation.findMany({
          where,
          include: donationInclude,
          orderBy,
          skip: (page - 1) * limit,
          take: limit,
        }),
        prismaClient.donation.count({ where }),
      ])

      return {
        items: items.map(toPublicDonation),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      }
    },

    async listMine(user) {
      const organisation = await prismaClient.organisation.findUnique({
        where: { userId: user.id },
      })
      if (!organisation) throw new HttpError(404, 'Organisation profile not found')

      const items = await prismaClient.donation.findMany({
        where: { donorOrganisationId: organisation.id },
        include: donationInclude,
        orderBy: [{ createdAt: 'desc' }],
      })
      return items.map(attachStatus)
    },

    async getById(user, id) {
      const donation = await prismaClient.donation.findUnique({
        where: { id },
        include: donationInclude,
      })
      if (!donation) throw new HttpError(404, 'Donation not found')

      if (user.role === 'DONOR') {
        if (donation.donorOrganisation.userId !== user.id) {
          throw new HttpError(403, 'This donation belongs to another donor')
        }
        return attachStatus(donation)
      }

      if (user.role === 'ADMIN') return attachStatus(donation)
      if (user.role !== 'NGO') throw new HttpError(403, 'You cannot view this donation')

      const publicEligible =
        !donation.cancelledAt &&
        donation.availableQuantity > 0 &&
        donation.pickupDeadline.getTime() > Date.now() &&
        donation.donorOrganisation.verificationStatus === 'VERIFIED' &&
        donation.donorOrganisation.user.isActive
      if (!publicEligible) throw new HttpError(404, 'Donation not found')
      return toPublicDonation(donation)
    },

    async update(user, id, input) {
      const organisation = await prismaClient.organisation.findUnique({
        where: { userId: user.id },
      })
      if (!organisation) throw new HttpError(404, 'Organisation profile not found')
      if (organisation.verificationStatus !== 'VERIFIED') {
        throw new HttpError(403, 'Unverified organisations cannot edit donation listings')
      }

      return prismaClient.$transaction(
        async (transaction) => {
          const donation = await transaction.donation.findUnique({
            where: { id },
            include: donationInclude,
          })
          if (!donation || donation.donorOrganisationId !== organisation.id) {
            throw new HttpError(404, 'Donation not found')
          }
          if (donation.cancelledAt) throw new HttpError(409, 'Cancelled donations cannot be edited')
          if (donation.pickupDeadline.getTime() <= Date.now()) {
            throw new HttpError(409, 'Expired donations cannot be edited')
          }

          const blockingClaims = await transaction.claim.count({
            where: {
              donationId: id,
              status: { in: ['RESERVED', 'FULFILLED'] },
            },
          })
          if (blockingClaims > 0) {
            throw new HttpError(409, 'Donations with reserved or fulfilled claims cannot be edited')
          }

          const preparedAt = input.preparedAt
            ? new Date(input.preparedAt)
            : donation.preparedAt
          const pickupDeadline = input.pickupDeadline
            ? new Date(input.pickupDeadline)
            : donation.pickupDeadline
          if (pickupDeadline.getTime() <= preparedAt.getTime()) {
            throw new HttpError(400, 'Pickup deadline must be after preparation time')
          }

          const data = { ...input }
          if (input.preparedAt) data.preparedAt = preparedAt
          if (input.pickupDeadline) data.pickupDeadline = pickupDeadline
          if (Object.hasOwn(input, 'totalQuantity')) {
            data.totalQuantity = input.totalQuantity
            data.availableQuantity = input.totalQuantity
          }

          const result = await transaction.donation.updateMany({
            where: {
              id,
              donorOrganisationId: organisation.id,
              cancelledAt: null,
              pickupDeadline: { gt: new Date() },
              updatedAt: donation.updatedAt,
            },
            data,
          })
          if (result.count !== 1) {
            throw new HttpError(409, 'Donation changed concurrently; refresh and try again')
          }

          const updated = await transaction.donation.findUnique({
            where: { id },
            include: donationInclude,
          })
          return attachStatus(updated)
        },
        { isolationLevel: 'Serializable' },
      )
    },

    async cancel(user, id) {
      const organisation = await prismaClient.organisation.findUnique({
        where: { userId: user.id },
      })
      if (!organisation) throw new HttpError(404, 'Organisation profile not found')

      return prismaClient.$transaction(
        async (transaction) => {
          const donation = await transaction.donation.findUnique({
            where: { id },
          })
          if (!donation || donation.donorOrganisationId !== organisation.id) {
            throw new HttpError(404, 'Donation not found')
          }
          if (donation.cancelledAt) throw new HttpError(409, 'Donation is already cancelled')
          if (donation.pickupDeadline.getTime() <= Date.now()) {
            throw new HttpError(409, 'Expired donations cannot be cancelled')
          }

          const blockingClaims = await transaction.claim.count({
            where: {
              donationId: id,
              status: { in: ['RESERVED', 'FULFILLED'] },
            },
          })
          if (blockingClaims > 0) {
            throw new HttpError(409, 'Donations with reserved or fulfilled claims cannot be cancelled')
          }

          const result = await transaction.donation.updateMany({
            where: {
              id,
              donorOrganisationId: organisation.id,
              cancelledAt: null,
              pickupDeadline: { gt: new Date() },
              updatedAt: donation.updatedAt,
            },
            data: { cancelledAt: new Date() },
          })
          if (result.count !== 1) {
            throw new HttpError(409, 'Donation changed concurrently; refresh and try again')
          }
          const updated = await transaction.donation.findUnique({
            where: { id },
            include: donationInclude,
          })
          return attachStatus(updated)
        },
        { isolationLevel: 'Serializable' },
      )
    },

    async listAdmin({ page, limit, search, status }) {
      const where = search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { donorOrganisation: { is: { name: { contains: search, mode: 'insensitive' } } } },
            ],
          }
        : {}
      const items = await prismaClient.donation.findMany({
        where,
        include: donationInclude,
        orderBy: { createdAt: 'desc' },
      })
      const enriched = items.map(attachStatus)
      const filtered = status ? enriched.filter((item) => item.status === status) : enriched
      const start = (page - 1) * limit
      return {
        items: filtered.slice(start, start + limit),
        pagination: {
          page,
          limit,
          total: filtered.length,
          pages: Math.ceil(filtered.length / limit),
        },
      }
    },
  }
}

export const donationService = createDonationService()
