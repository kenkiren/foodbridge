import { z } from 'zod'

const isoTimestamp = z.iso.datetime({
  offset: true,
  local: false,
})

const optionalHttpsUrl = z
  .preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    z.union([
      z.null(),
      z.string().url().refine((value) => /^https:\/\//i.test(value), {
        message: 'Image URL must use HTTPS',
      }),
    ]).optional(),
  )

const donationFields = {
  title: z.string().trim().min(2).max(120),
  description: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    z.string().trim().max(2000).nullable().optional(),
  ),
  foodType: z.enum(['VEG', 'NON_VEG', 'MIXED']),
  totalQuantity: z.number().int().positive(),
  imageUrl: optionalHttpsUrl,
  pickupAddress: z.string().trim().min(3).max(250),
  latitude: z.number().finite().min(-90).max(90).optional(),
  longitude: z.number().finite().min(-180).max(180).optional(),
  preparedAt: isoTimestamp,
  pickupDeadline: isoTimestamp,
}

export const createDonationSchema = z
  .object(donationFields)
  .strict()
  .superRefine((value, context) => {
    const preparedAt = new Date(value.preparedAt)
    const pickupDeadline = new Date(value.pickupDeadline)
    const now = new Date()
    if (preparedAt.getTime() > now.getTime()) {
      context.addIssue({
        code: 'custom',
        path: ['preparedAt'],
        message: 'Preparation time cannot be in the future',
      })
    }
    if (pickupDeadline.getTime() <= now.getTime()) {
      context.addIssue({
        code: 'custom',
        path: ['pickupDeadline'],
        message: 'Pickup deadline must be in the future',
      })
    }
    if (pickupDeadline.getTime() <= preparedAt.getTime()) {
      context.addIssue({
        code: 'custom',
        path: ['pickupDeadline'],
        message: 'Pickup deadline must be after preparation time',
      })
    }
  })

export const updateDonationSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    description: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
      z.string().trim().max(2000).nullable().optional(),
    ),
    foodType: z.enum(['VEG', 'NON_VEG', 'MIXED']).optional(),
    totalQuantity: z.number().int().positive().optional(),
    imageUrl: optionalHttpsUrl,
    pickupAddress: z.string().trim().min(3).max(250).optional(),
    latitude: z.number().finite().min(-90).max(90).optional(),
    longitude: z.number().finite().min(-180).max(180).optional(),
    preparedAt: isoTimestamp.optional(),
    pickupDeadline: isoTimestamp.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  })
  .superRefine((value, context) => {
    if (value.preparedAt) {
      const preparedAt = new Date(value.preparedAt)
      if (preparedAt.getTime() > Date.now()) {
        context.addIssue({
          code: 'custom',
          path: ['preparedAt'],
          message: 'Preparation time cannot be in the future',
        })
      }
    }
    if (value.pickupDeadline) {
      const pickupDeadline = new Date(value.pickupDeadline)
      if (pickupDeadline.getTime() <= Date.now()) {
        context.addIssue({
          code: 'custom',
          path: ['pickupDeadline'],
          message: 'Pickup deadline must be in the future',
        })
      }
      if (value.preparedAt && pickupDeadline.getTime() <= new Date(value.preparedAt).getTime()) {
        context.addIssue({
          code: 'custom',
          path: ['pickupDeadline'],
          message: 'Pickup deadline must be after preparation time',
        })
      }
    }
  })

export const donationIdSchema = z.object({ id: z.string().trim().min(1) }).strict()

export const donationListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    foodType: z.enum(['VEG', 'NON_VEG', 'MIXED']).optional(),
    city: z.string().trim().max(100).optional(),
    minAvailable: z.coerce.number().int().min(1).optional(),
    sort: z.enum(['newest', 'pickupDeadline']).default('newest'),
  })
  .strict()

export const adminDonationListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    status: z.enum(['OPEN', 'PARTIALLY_CLAIMED', 'FULLY_CLAIMED', 'COMPLETED', 'EXPIRED', 'CANCELLED']).optional(),
  })
  .strict()
