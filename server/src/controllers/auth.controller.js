import { accessTokenCookie, signAccessToken } from '../utils/jwt.js'
import { cookieOptions } from '../config/env.js'
import { sanitizeUser } from '../services/auth.service.js'

export function createAuthController(service) {
  return {
    register: async (request, response) => {
      const user = await service.register(request.body)
      response.status(201).json({
        success: true,
        message: 'Registration successful. You can now log in.',
        user: sanitizeUser(user),
      })
    },

    login: async (request, response) => {
      const user = await service.login(request.body.email, request.body.password)
      response.cookie(accessTokenCookie.name, signAccessToken(user.id), {
        ...cookieOptions,
        maxAge: accessTokenCookie.maxAge,
      })
      response.json({ success: true, user: sanitizeUser(user) })
    },

    logout: (_request, response) => {
      response.clearCookie(accessTokenCookie.name, cookieOptions)
      response.json({ success: true, message: 'Logged out successfully' })
    },

    me: (request, response) => {
      response.json({ success: true, user: sanitizeUser(request.user) })
    },
  }
}
