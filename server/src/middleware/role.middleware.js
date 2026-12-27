import { HttpError } from './error.middleware.js'

export function authorize(...allowedRoles) {
  return function roleAuthorization(request, _response, next) {
    if (!request.user) {
      return next(new HttpError(401, 'Authentication required'))
    }
    if (!allowedRoles.includes(request.user.role)) {
      return next(new HttpError(403, 'You are not allowed to access this resource'))
    }
    return next()
  }
}
