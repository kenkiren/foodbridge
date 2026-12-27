import { allowedOrigins } from '../config/env.js'
import { HttpError } from './error.middleware.js'

const stateChangingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export function createCsrfProtection(origins = allowedOrigins) {
  return function csrfProtection(request, _response, next) {
    if (!stateChangingMethods.has(request.method)) return next()

    const origin = request.get('origin')
    if (!origin || !origins.includes(origin)) {
      return next(new HttpError(403, 'Untrusted request origin'))
    }
    if (request.get('x-foodbridge-request') !== '1') {
      return next(new HttpError(403, 'Required request header is missing'))
    }

    return next()
  }
}

export const csrfProtection = createCsrfProtection()
