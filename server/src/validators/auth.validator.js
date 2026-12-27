import { z } from 'zod'

const email = z.string().trim().email().transform((value) => value.toLowerCase())
const password = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    message: 'Password must not exceed 72 UTF-8 bytes',
  })

const coordinates = {
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
}

const organisationFields = {
  organisationName: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  address: z.string().trim().min(3).max(250),
  city: z.string().trim().min(2).max(100),
  ...coordinates,
}

const registrationBase = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  password,
  role: z.enum(['DONOR', 'NGO', 'VOLUNTEER']),
})

export const registerSchema = z
  .discriminatedUnion('role', [
    registrationBase.extend(organisationFields).extend({ role: z.literal('DONOR') }).strict(),
    registrationBase.extend(organisationFields).extend({ role: z.literal('NGO') }).strict(),
    registrationBase
      .extend({
        city: z.string().trim().min(2).max(100),
        phone: z.string().trim().min(7).max(30).optional(),
      })
      .extend({ role: z.literal('VOLUNTEER') })
      .strict(),
  ])

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1),
  })
  .strict()
