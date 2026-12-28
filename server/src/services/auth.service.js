import bcrypt from 'bcrypt'
import prisma from '../config/db.js'
import { HttpError } from '../middleware/error.middleware.js'

const saltRounds = 12

export function sanitizeUser(user) {
  const { id, name, email, role, organisation, volunteerProfile } = user
  return {
    id,
    name,
    email,
    role,
    organisation: organisation
      ? {
          id: organisation.id,
          name: organisation.name,
          description: organisation.description,
          phone: organisation.phone,
          address: organisation.address,
          city: organisation.city,
          latitude: organisation.latitude,
          longitude: organisation.longitude,
          verificationStatus: organisation.verificationStatus,
          verificationNote: organisation.verificationNote,
          reviewedAt: organisation.reviewedAt,
        }
      : null,
    volunteerProfile: volunteerProfile
      ? {
          id: volunteerProfile.id,
          city: volunteerProfile.city,
          phone: volunteerProfile.phone,
        }
      : null,
  }
}

export function createAuthService(prismaClient = prisma) {
  return {
    async register(input) {
      const passwordHash = await bcrypt.hash(input.password, saltRounds)
      try {
        return await prismaClient.$transaction(async (transaction) => {
          const user = await transaction.user.create({
            data: {
              name: input.name,
              email: input.email,
              passwordHash,
              role: input.role,
            },
          })

          if (input.role === 'DONOR' || input.role === 'NGO') {
            const organisation = await transaction.organisation.create({
              data: {
                userId: user.id,
                name: input.organisationName,
                description: input.description,
                phone: input.phone,
                address: input.address,
                city: input.city,
                latitude: input.latitude,
                longitude: input.longitude,
                verificationStatus: 'PENDING',
              },
            })
            return { ...user, organisation, volunteerProfile: null }
          }

          const volunteerProfile = await transaction.volunteerProfile.create({
            data: {
              userId: user.id,
              phone: input.phone,
              city: input.city,
            },
          })
          return { ...user, organisation: null, volunteerProfile }
        })
      } catch (error) {
        if (error.code === 'P2002') {
          throw new HttpError(409, 'An account with this email already exists')
        }
        throw error
      }
    },

    async login(email, password) {
      const user = await prismaClient.user.findUnique({
        where: { email },
        include: { organisation: true, volunteerProfile: true },
      })

      if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new HttpError(401, 'Invalid email or password')
      }
      return user
    },

  }
}

export const authService = createAuthService()
