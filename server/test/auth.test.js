import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cookieParser from 'cookie-parser'
import jwt from 'jsonwebtoken'
import request from 'supertest'

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/foodbridge_test'
process.env.JWT_SECRET ||= 'foodbridge-test-secret-value-that-is-long-enough'
process.env.NODE_ENV = 'test'

let createApp
let createAuthenticate
let createRequireVerifiedOrganisation
let authorize
let requireVerifiedOrganisation
let errorMiddleware
let signAccessToken
let bcrypt

before(async () => {
  ;({ createApp } = await import('../app.js'))
  ;({ createAuthenticate, createRequireVerifiedOrganisation } = await import(
    '../src/middleware/auth.middleware.js'
  ))
  ;({ authorize } = await import('../src/middleware/role.middleware.js'))
  ;({ errorMiddleware } = await import('../src/middleware/error.middleware.js'))
  ;({ signAccessToken } = await import('../src/utils/jwt.js'))
  ;({ default: bcrypt } = await import('bcrypt'))
  requireVerifiedOrganisation = createRequireVerifiedOrganisation()
})

const origin = 'http://localhost:5173'
const csrf = (testRequest) =>
  testRequest.set('Origin', origin).set('X-Foodbridge-Request', '1')

function createDatabase() {
  const users = []
  let nextId = 1

  const client = {
    $transaction: (callback) => callback(client),
    user: {
      create: async ({ data }) => {
        if (users.some((user) => user.email === data.email)) {
          throw { code: 'P2002' }
        }
        const user = {
          id: `user-${nextId++}`,
          isActive: true,
          organisation: null,
          volunteerProfile: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        }
        users.push(user)
        return user
      },
      findUnique: async ({ where }) =>
        users.find((user) => user.id === where.id || user.email === where.email) || null,
    },
    organisation: {
      create: async ({ data }) => {
        const organisation = {
          id: `organisation-${nextId++}`,
          ...data,
        }
        const user = users.find((candidate) => candidate.id === data.userId)
        user.organisation = organisation
        return organisation
      },
    },
    volunteerProfile: {
      create: async ({ data }) => {
        const profile = { id: `volunteer-${nextId++}`, ...data }
        const user = users.find((candidate) => candidate.id === data.userId)
        user.volunteerProfile = profile
        return profile
      },
    },
  }

  return { client, users }
}

function donorRegistration(overrides = {}) {
  return {
    name: 'Asha Rao',
    email: '  ASHA@example.com ',
    password: 'donor-password-12',
    role: 'DONOR',
    organisationName: 'Asha Community Kitchen',
    description: 'Fresh meals',
    phone: '+91-8000000001',
    address: '12 MG Road',
    city: 'Bengaluru',
    latitude: 12.9716,
    longitude: 77.5946,
    ...overrides,
  }
}

function createTestApp(options = {}) {
  const database = createDatabase()
  return {
    ...database,
    app: createApp({
      prismaClient: database.client,
      allowedOrigins: [origin],
      ...options,
    }),
  }
}

test('registers donor and NGO organisations as pending and creates volunteer profiles', async () => {
  const { app, users } = createTestApp()
  const donor = await csrf(request(app).post('/api/auth/register')).send(donorRegistration())
  assert.equal(donor.status, 201)
  assert.equal(donor.body.user.email, 'asha@example.com')
  assert.equal(donor.body.user.organisation.verificationStatus, 'PENDING')
  assert.equal('passwordHash' in donor.body.user, false)

  const ngo = await csrf(request(app).post('/api/auth/register')).send(
    donorRegistration({
      name: 'Nila Das',
      email: 'ngo@example.com',
      role: 'NGO',
      organisationName: 'Nila Seva',
    }),
  )
  assert.equal(ngo.status, 201)
  assert.equal(ngo.body.user.organisation.verificationStatus, 'PENDING')

  const volunteer = await csrf(request(app).post('/api/auth/register')).send({
    name: 'Ravi Kumar',
    email: 'ravi@example.com',
    password: 'volunteer-pass-12',
    role: 'VOLUNTEER',
    city: 'Pune',
    phone: '+91-8000000002',
  })
  assert.equal(volunteer.status, 201)
  assert.equal(volunteer.body.user.volunteerProfile.city, 'Pune')
  assert.equal(users.length, 3)
})

test('rejects duplicate emails, public admin registration, invalid passwords and privileged fields', async () => {
  const { app } = createTestApp({ registerLimit: 20 })
  const registration = donorRegistration()
  assert.equal(
    (await csrf(request(app).post('/api/auth/register')).send(registration)).status,
    201,
  )
  assert.equal(
    (await csrf(request(app).post('/api/auth/register')).send(registration)).status,
    409,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({ email: 'admin@example.com', role: 'ADMIN' }),
      )
    ).status,
    400,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({ email: 'short@example.com', password: 'too-short' }),
      )
    ).status,
    400,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({ email: 'long@example.com', password: '😀'.repeat(19) }),
      )
    ).status,
    400,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({ email: 'privileged@example.com', isActive: false }),
      )
    ).status,
    400,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({
          email: 'verified@example.com',
          verificationStatus: 'VERIFIED',
        }),
      )
    ).status,
    400,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({ email: 'invalid-email', verificationStatus: 'VERIFIED' }),
      )
    ).status,
    400,
  )
  assert.equal(
    (
      await csrf(request(app).post('/api/auth/register')).send(
        donorRegistration({
          email: 'unicode@example.com',
          password: '😀'.repeat(18),
        }),
      )
    ).status,
    201,
  )
})

test('logs in with a secure cookie, rejects invalid credentials and preserves session in /me', async () => {
  const { app } = createTestApp()
  const agent = request.agent(app)
  await csrf(agent.post('/api/auth/register')).send(donorRegistration())

  const invalid = await csrf(agent.post('/api/auth/login')).send({
    email: 'asha@example.com',
    password: 'wrong-password-12',
  })
  assert.equal(invalid.status, 401)
  assert.equal(invalid.body.message, 'Invalid email or password')

  const login = await csrf(agent.post('/api/auth/login')).send({
    email: ' ASHA@example.com ',
    password: 'donor-password-12',
  })
  assert.equal(login.status, 200)
  assert.equal(login.body.user.role, 'DONOR')
  assert.equal(JSON.stringify(login.body).includes('passwordHash'), false)
  assert.equal(JSON.stringify(login.body).includes('foodbridge_token'), false)
  const cookie = login.headers['set-cookie'][0]
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /SameSite=Strict/i)
  assert.match(cookie, /Path=\//i)

  const current = await agent.get('/api/auth/me')
  assert.equal(current.status, 200)
  assert.equal(current.body.user.email, 'asha@example.com')
  assert.equal(current.body.user.organisation.verificationStatus, 'PENDING')
})

test('requires authentication, rejects expired or invalid JWTs, and rejects disabled accounts', async () => {
  const { app, users } = createTestApp()
  assert.equal((await request(app).get('/api/auth/me')).status, 401)

  const expired = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: -1,
  })
  assert.equal(
    (await request(app).get('/api/auth/me').set('Cookie', `foodbridge_token=${expired}`)).status,
    401,
  )

  const wrongAlgorithm = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET, {
    algorithm: 'HS384',
    expiresIn: '1h',
  })
  assert.equal(
    (
      await request(app)
        .get('/api/auth/me')
        .set('Cookie', `foodbridge_token=${wrongAlgorithm}`)
    ).status,
    401,
  )

  await csrf(request(app).post('/api/auth/register')).send(donorRegistration())
  users[0].isActive = false
  const disabledLogin = await csrf(request(app).post('/api/auth/login')).send({
    email: 'asha@example.com',
    password: 'donor-password-12',
  })
  assert.equal(disabledLogin.status, 401)
  assert.equal(disabledLogin.body.message, 'Invalid email or password')
  const token = signAccessToken(users[0].id)
  assert.equal(
    (await request(app).get('/api/auth/me').set('Cookie', `foodbridge_token=${token}`)).status,
    401,
  )
})

test('enforces role permissions and verified organisation requirements', async () => {
  const database = createDatabase()
  const passwordHash = await bcrypt.hash('donor-password-12', 12)
  const donor = await database.client.user.create({
    data: {
      name: 'Donor',
      email: 'donor@example.com',
      passwordHash,
      role: 'DONOR',
    },
  })
  donor.organisation = {
    id: 'org-1',
    userId: donor.id,
    verificationStatus: 'PENDING',
  }

  const protectedApp = express()
  protectedApp.use(cookieParser())
  protectedApp.get(
    '/donor',
    createAuthenticate(database.client),
    authorize('DONOR'),
    (_request, response) => response.json({ success: true }),
  )
  protectedApp.get(
    '/verified',
    createAuthenticate(database.client),
    requireVerifiedOrganisation,
    (_request, response) => response.json({ success: true }),
  )
  protectedApp.use(errorMiddleware)

  const donorCookie = `foodbridge_token=${signAccessToken(donor.id)}`
  assert.equal((await request(protectedApp).get('/donor').set('Cookie', donorCookie)).status, 200)
  assert.equal((await request(protectedApp).get('/verified').set('Cookie', donorCookie)).status, 403)
  donor.organisation.verificationStatus = 'VERIFIED'
  assert.equal((await request(protectedApp).get('/verified').set('Cookie', donorCookie)).status, 200)
  donor.role = 'VOLUNTEER'
  assert.equal((await request(protectedApp).get('/donor').set('Cookie', donorCookie)).status, 403)

  const volunteer = await database.client.user.create({
    data: {
      name: 'Volunteer',
      email: 'volunteer@example.com',
      passwordHash,
      role: 'VOLUNTEER',
    },
  })
  const volunteerCookie = `foodbridge_token=${signAccessToken(volunteer.id)}`
  assert.equal(
    (await request(protectedApp).get('/donor').set('Cookie', volunteerCookie)).status,
    403,
  )
})

test('rejects state changes without trusted origin and required custom header', async () => {
  const { app } = createTestApp()
  const body = donorRegistration()
  assert.equal((await request(app).post('/api/auth/register').send(body)).status, 403)
  assert.equal(
    (await request(app).post('/api/auth/register').set('Origin', 'https://evil.example').send(body))
      .status,
    403,
  )
  assert.equal(
    (
      await request(app)
        .post('/api/auth/register')
        .set('Origin', origin)
        .send(body)
    ).status,
    403,
  )
})

test('rate limits repeated login requests and clears cookie on logout', async () => {
  const { app } = createTestApp({ loginLimit: 2 })
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await csrf(request(app).post('/api/auth/login')).send({
      email: 'missing@example.com',
      password: 'missing-password-12',
    })
    assert.equal(response.status, 401)
  }
  const limited = await csrf(request(app).post('/api/auth/login')).send({
    email: 'missing@example.com',
    password: 'missing-password-12',
  })
  assert.equal(limited.status, 429)

  const { app: logoutApp } = createTestApp()
  const agent = request.agent(logoutApp)
  await csrf(agent.post('/api/auth/register')).send(donorRegistration())
  await csrf(agent.post('/api/auth/login')).send({
    email: 'asha@example.com',
    password: 'donor-password-12',
  })
  const logout = await csrf(agent.post('/api/auth/logout'))
  assert.equal(logout.status, 200)
  assert.match(logout.headers['set-cookie'][0], /foodbridge_token=;/)
  assert.equal((await agent.get('/api/auth/me')).status, 401)
})
