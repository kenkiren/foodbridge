import { z } from 'zod'

export const userIdSchema = z.object({ id: z.string().trim().min(1) }).strict()

export const userStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict()

export const userListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    role: z.enum(['DONOR', 'NGO', 'VOLUNTEER', 'ADMIN']).optional(),
    isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  })
  .strict()
