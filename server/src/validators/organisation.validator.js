import { z } from 'zod'

const optionalText = (max) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    z.string().trim().max(max).nullable().optional(),
  )

const organisationFields = {
  name: z.string().trim().min(2).max(120),
  description: optionalText(1000),
  phone: optionalText(30),
  address: z.string().trim().min(3).max(250),
  city: z.string().trim().min(2).max(100),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
}

export const updateOrganisationSchema = z
  .object(organisationFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one organisation field to update',
  })

export const organisationIdSchema = z.object({ id: z.string().trim().min(1) }).strict()

export const verifyOrganisationSchema = z
  .object({
    decision: z.enum(['VERIFIED', 'REJECTED']),
    reason: optionalText(1000),
    expectedUpdatedAt: z.iso.datetime(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.decision === 'REJECTED' && !value.reason?.trim()) {
      context.addIssue({
        code: 'custom',
        path: ['reason'],
        message: 'A rejection reason is required',
      })
    }
    if (value.decision === 'VERIFIED' && value.reason) {
      context.addIssue({
        code: 'custom',
        path: ['reason'],
        message: 'A rejection reason is only allowed when rejecting',
      })
    }
  })

export const organisationListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    role: z.enum(['DONOR', 'NGO']).optional(),
    verificationStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
  })
  .strict()
