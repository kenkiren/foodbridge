import 'dotenv/config'

export function assertEnvironment() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be configured in server/.env')
  }
  if (!/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL)) {
    throw new Error('DATABASE_URL must use the PostgreSQL protocol')
  }

  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes')
  }
  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_ORIGIN) {
    throw new Error('CLIENT_ORIGIN must be configured in production')
  }
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
}

export const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
