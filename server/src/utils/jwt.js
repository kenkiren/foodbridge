import jwt from 'jsonwebtoken'

const expiresIn = '1h'

export function signAccessToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn,
    subject: userId,
  })
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ['HS256'],
  })
}

export const accessTokenCookie = {
  name: 'foodbridge_token',
  maxAge: 60 * 60 * 1000,
}
