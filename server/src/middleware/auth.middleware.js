import prisma from '../config/db.js'
import { HttpError } from './error.middleware.js'
import { verifyAccessToken } from '../utils/jwt.js'

export function createAuthenticate(prismaClient = prisma) {
  return async function authenticate(request, _response, next) {
    const token = request.cookies?.foodbridge_token

    if (!token) {
      return next(new HttpError(401, 'Authentication required'))
    }

    try {
      const payload = verifyAccessToken(token)
      if (typeof payload === 'string' || !payload.sub) {
        throw new Error('Invalid token subject')
      }

      const user = await prismaClient.user.findUnique({
        where: { id: payload.sub },
        include: { organisation: true, volunteerProfile: true },
      })

      if (!user || !user.isActive) {
        return next(new HttpError(401, 'Authentication required'))
      }

      request.user = user
      return next()
    } catch (error) {
      if (error instanceof HttpError) return next(error)
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return next(new HttpError(401, 'Authentication required'))
      }
      return next(error)
    }
  }
}

export const authenticate = createAuthenticate()

export function createRequireVerifiedOrganisation() {
  return function requireVerifiedOrganisation(request, _response, next) {
    const { role, organisation } = request.user || {}
    if (!['DONOR', 'NGO'].includes(role) || !organisation) {
      return next(new HttpError(403, 'A verified organisation is required'))
    }
    if (organisation.verificationStatus !== 'VERIFIED') {
      return next(new HttpError(403, 'Organisation verification is required'))
    }
    return next()
  }
}

export const requireVerifiedOrganisation = createRequireVerifiedOrganisation()
