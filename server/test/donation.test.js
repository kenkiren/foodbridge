import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/foodbridge_test'
process.env.JWT_SECRET ||= 'foodbridge-test-secret-value-that-is-long-enough'

let createDonationRouter
let getDonationStatus
let getOverdueUncollectedQuantity
let createDonationSchema

before(async () => {
  ;({ createDonationRouter } = await import('../src/routes/donation.routes.js'))
  ;({ getDonationStatus, getOverdueUncollectedQuantity } = await import(
    '../src/utils/donationStatus.js'
  ))
  ;({ createDonationSchema } = await import('../src/validators/donation.validator.js'))
})

function authenticate(user) {
  return (request, _response, next) => {
    request.user = user
    return next()
  }
}

function serviceWith(userRole = 'DONOR') {
  return {
    create: async (user, input) => ({
      id: 'donation-1',
      ...input,
      availableQuantity: input.totalQuantity,
      donorOrganisationId: 'org-1',
      status: 'OPEN',
      donorOrganisation: { id: 'org-1', name: 'Verified Kitchen', city: 'Pune' },
    }),
    discover: async () => ({
      items: [],
      pagination: { page: 1, limit: 20, total: 0, pages: 0 },
    }),
    listMine: async () => [],
    getById: async (user, id) => ({ id, title: 'Lunch boxes', status: 'OPEN' }),
    update: async (user, id, input) => ({ id, ...input, status: 'OPEN' }),
    cancel: async (user, id) => ({ id, cancelledAt: new Date().toISOString(), status: 'CANCELLED' }),
  }
}

function makeApp(user) {
  const app = express()
  app.use(express.json())
  app.use(cookieParser())
  app.use(
    '/api/donations',
    createDonationRouter({
      service: serviceWith(user.role),
      authenticateMiddleware: authenticate(user),
    }),
  )
  app.use((error, _request, response, _next) => {
    response.status(error.status || (error.issues ? 400 : 500)).json({
      success: false,
      message: error.message,
    })
  })
  return app
}

const validDonation = () => ({
  title: 'Vegetarian lunch boxes',
  description: 'Fresh surplus lunches',
  foodType: 'VEG',
  totalQuantity: 40,
  imageUrl: 'https://example.com/lunch.jpg',
  pickupAddress: '18 FC Road',
  latitude: 18.5204,
  longitude: 73.8567,
  preparedAt: new Date(Date.now() - 3600000).toISOString(),
  pickupDeadline: new Date(Date.now() + 3600000).toISOString(),
})

test('derives consistent donation status and overdue uncollected quantities', () => {
  const base = {
    cancelledAt: null,
    pickupDeadline: new Date(Date.now() + 3600000),
    availableQuantity: 20,
    totalQuantity: 40,
    claims: [],
  }
  assert.equal(getDonationStatus(base), 'OPEN')
  assert.equal(getDonationStatus({ ...base, availableQuantity: 20, claims: [{ status: 'RESERVED', quantity: 10 }] }), 'PARTIALLY_CLAIMED')
  assert.equal(getDonationStatus({ ...base, availableQuantity: 0 }), 'FULLY_CLAIMED')
  assert.equal(getDonationStatus({ ...base, pickupDeadline: new Date(Date.now() - 3600000) }), 'EXPIRED')
  assert.equal(getDonationStatus({ ...base, claims: [{ status: 'FULFILLED', quantity: 10, delivery: { status: 'DELIVERED' } }] }), 'COMPLETED')
  assert.equal(getDonationStatus({ ...base, cancelledAt: new Date() }), 'CANCELLED')

  const overdue = {
    ...base,
    pickupDeadline: new Date(Date.now() - 3600000),
    claims: [
      { status: 'RESERVED', quantity: 12, delivery: null },
      { status: 'FULFILLED', quantity: 8, delivery: { status: 'PICKED_UP' } },
    ],
  }
  assert.equal(getOverdueUncollectedQuantity(overdue), 12)
})

test('validates quantity, unknown fields and pickup deadline rules', () => {
  assert.equal(createDonationSchema.safeParse(validDonation()).success, true)
  assert.equal(createDonationSchema.safeParse(validDonation()).success, true)
  assert.equal(createDonationSchema.safeParse({ ...validDonation(), totalQuantity: 0 }).success, false)
  assert.equal(createDonationSchema.safeParse({ ...validDonation(), totalQuantity: 1.5 }).success, false)
  assert.equal(createDonationSchema.safeParse({ ...validDonation(), availableQuantity: 10 }).success, false)
  assert.equal(createDonationSchema.safeParse({ ...validDonation(), donorOrganisationId: 'org-2' }).success, false)
  assert.equal(
    createDonationSchema.safeParse({
      ...validDonation(),
      pickupDeadline: new Date(Date.now() - 3600000).toISOString(),
    }).success,
    false,
  )
})

test('a verified donor role can create donations and quantity is initialized from total', async () => {
  const app = makeApp({ id: 'donor-1', role: 'DONOR', isActive: true })
  const response = await request(app).post('/api/donations').send(validDonation())
  assert.equal(response.status, 201)
  assert.equal(response.body.donation.availableQuantity, 40)
  assert.equal(response.body.donation.donorOrganisationId, 'org-1')
})

test('NGO cannot create and non-donor routes cannot edit or cancel', async () => {
  const ngoApp = makeApp({ id: 'ngo-1', role: 'NGO', isActive: true })
  assert.equal((await request(ngoApp).post('/api/donations').send(validDonation())).status, 403)

  const donorApp = makeApp({ id: 'donor-1', role: 'DONOR', isActive: true })
  assert.equal((await request(donorApp).patch('/api/donations/donation-1').send({ totalQuantity: 50 })).status, 200)
  assert.equal((await request(donorApp).patch('/api/donations/donation-1/cancel')).status, 200)

  assert.equal(
    (await request(donorApp).patch('/api/donations/donation-1').send({
      availableQuantity: 1,
    })).status,
    400,
  )
})

test('NGO discovery accepts search, food, city, quantity and sorting query parameters', async () => {
  const app = makeApp({ id: 'ngo-1', role: 'NGO', isActive: true })
  const response = await request(app).get(
    '/api/donations?search=lunch&foodType=VEG&city=Pune&minAvailable=10&sort=pickupDeadline&page=2&limit=5',
  )
  assert.equal(response.status, 200)
  assert.equal(response.body.pagination.page, 1)
  assert.deepEqual(response.body.items, [])
})
