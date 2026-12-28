import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/foodbridge_test'
process.env.JWT_SECRET ||= 'foodbridge-test-secret-value-that-is-long-enough'

let createApp
let signAccessToken

before(async () => {
  ;({ createApp } = await import('../app.js'))
  ;({ signAccessToken } = await import('../src/utils/jwt.js'))
})

const origin = 'http://localhost:5173'
const requestWithCsrf = (testRequest) =>
  testRequest.set('Origin', origin).set('X-Foodbridge-Request', '1')

function createDatabase() {
  const users = [
    { id: 'admin-1', name: 'Admin User', email: 'admin@example.com', role: 'ADMIN', isActive: true, passwordHash: 'secret-hash', createdAt: new Date(), updatedAt: new Date() },
    { id: 'admin-2', name: 'Second Admin', email: 'admin2@example.com', role: 'ADMIN', isActive: true, passwordHash: 'secret-hash', createdAt: new Date(), updatedAt: new Date() },
    { id: 'donor-1', name: 'Donor User', email: 'donor@example.com', role: 'DONOR', isActive: true, passwordHash: 'secret-hash', createdAt: new Date(), updatedAt: new Date() },
    { id: 'ngo-1', name: 'NGO User', email: 'ngo@example.com', role: 'NGO', isActive: true, passwordHash: 'secret-hash', createdAt: new Date(), updatedAt: new Date() },
    { id: 'volunteer-1', name: 'Volunteer User', email: 'volunteer@example.com', role: 'VOLUNTEER', isActive: true, passwordHash: 'secret-hash', createdAt: new Date(), updatedAt: new Date() },
  ]
  const organisations = [
    {
      id: 'org-donor',
      userId: 'donor-1',
      name: 'Harvest Kitchen',
      description: 'Community meals',
      phone: '+91-9000000001',
      address: '12 MG Road',
      city: 'Bengaluru',
      latitude: 12.9716,
      longitude: 77.5946,
      verificationStatus: 'PENDING',
      verificationNote: null,
      reviewedAt: null,
      reviewedById: null,
      createdAt: new Date(),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
    {
      id: 'org-ngo',
      userId: 'ngo-1',
      name: 'Hope Seva',
      description: null,
      phone: null,
      address: '4 FC Road',
      city: 'Pune',
      latitude: 18.5204,
      longitude: 73.8567,
      verificationStatus: 'REJECTED',
      verificationNote: 'Please confirm your address.',
      reviewedAt: new Date('2026-01-03T00:00:00.000Z'),
      reviewedById: 'admin-1',
      createdAt: new Date(),
      updatedAt: new Date('2026-01-03T00:00:00.000Z'),
    },
  ]

  const relationForUser = (user, include) => {
    if (!user || !include) return user
    return {
      ...user,
      ...(include.organisation
        ? { organisation: organisations.find((organisation) => organisation.userId === user.id) || null }
        : {}),
      ...(include.volunteerProfile ? { volunteerProfile: null } : {}),
    }
  }
  const project = (item, select) => {
    if (!item || !select) return item
    return Object.fromEntries(Object.keys(select).filter((key) => select[key]).map((key) => [key, item[key]]))
  }
  const matches = (item, where, entity = 'user') => {
    if (!where) return true
    if (where.role && item.role !== where.role) return false
    if (where.isActive !== undefined && item.isActive !== where.isActive) return false
    if (where.verificationStatus && item.verificationStatus !== where.verificationStatus) return false
    if (where.user?.role && users.find((user) => user.id === item.userId)?.role !== where.user.role) return false
    if (where.OR) {
      const found = where.OR.some((condition) => {
        const [key, filter] = Object.entries(condition)[0]
        if (key === 'user') {
          const user = users.find((candidate) => candidate.id === item.userId)
          if (!user) return false
          return Object.entries(filter).some(([field, value]) => {
            if (field === 'role') return user.role === value
            return user[field]?.toLowerCase().includes(value.contains.toLowerCase())
          })
        }
        return item[key]?.toLowerCase().includes(filter.contains.toLowerCase())
      })
      if (!found) return false
    }
    return entity !== 'organisation' || true
  }
  const db = {
    $transaction: (operation) =>
      typeof operation === 'function' ? operation(db) : Promise.all(operation),
    user: {
      findUnique: async ({ where, include, select }) => {
        const user = users.find((item) => item.id === where.id || item.email === where.email)
        return project(relationForUser(user, include), select)
      },
      findMany: async ({ where, select, skip, take }) =>
        users.filter((item) => matches(item, where)).slice(skip, skip + take).map((item) => project(item, select)),
      count: async ({ where } = {}) => users.filter((item) => matches(item, where)).length,
      updateMany: async ({ where, data }) => {
        const user = users.find(
          (item) =>
            item.id === where.id &&
            (!where.role?.not || item.role !== where.role.not) &&
            (where.isActive === undefined || item.isActive === where.isActive),
        )
        if (!user) return { count: 0 }
        Object.assign(user, data, { updatedAt: new Date() })
        return { count: 1 }
      },
    },
    organisation: {
      findUnique: async ({ where, include }) => {
        const item = organisations.find(
          (organisation) =>
            organisation.id === where.id ||
            organisation.userId === where.userId,
        )
        if (!item) return null
        return {
          ...item,
          ...(include?.user
            ? { user: project(users.find((user) => user.id === item.userId), include.user.select) }
            : {}),
          ...(include?.reviewedBy
            ? { reviewedBy: project(users.find((user) => user.id === item.reviewedById), include.reviewedBy.select) }
            : {}),
        }
      },
      findMany: async ({ where, include, skip, take }) =>
        organisations
          .filter((item) => matches(item, where, 'organisation'))
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(skip, skip + take)
          .map((item) => ({
            ...item,
            ...(include?.user
              ? { user: project(users.find((user) => user.id === item.userId), include.user.select) }
              : {}),
            ...(include?.reviewedBy
              ? { reviewedBy: project(users.find((user) => user.id === item.reviewedById), include.reviewedBy.select) }
              : {}),
          })),
      count: async ({ where } = {}) => organisations.filter((item) => matches(item, where, 'organisation')).length,
      update: async ({ where, data }) => {
        const item = organisations.find(
          (organisation) => organisation.id === where.id && (!where.userId || organisation.userId === where.userId),
        )
        if (!item) throw { code: 'P2025' }
        Object.assign(item, data, { updatedAt: new Date() })
        return item
      },
      updateMany: async ({ where, data }) => {
        const item = organisations.find(
          (organisation) =>
            organisation.id === where.id &&
            (!where.userId || organisation.userId === where.userId) &&
            (!where.verificationStatus || organisation.verificationStatus === where.verificationStatus) &&
            (!where.updatedAt || organisation.updatedAt.getTime() === where.updatedAt.getTime()),
        )
        if (!item) return { count: 0 }
        Object.assign(item, data, { updatedAt: new Date() })
        return { count: 1 }
      },
    },
  }
  return { db, users, organisations }
}

function authCookie(userId) {
  return `foodbridge_token=${signAccessToken(userId)}`
}

function makeApp() {
  const database = createDatabase()
  return { ...database, app: createApp({ prismaClient: database.db, allowedOrigins: [origin] }) }
}

test('donors and NGOs read only their own organisation profile and cannot self-verify', async () => {
  const { app, organisations } = makeApp()
  const donorProfile = await request(app).get('/api/organisations/me').set('Cookie', authCookie('donor-1'))
  assert.equal(donorProfile.status, 200)
  assert.equal(donorProfile.body.organisation.id, 'org-donor')

  const ngoProfile = await request(app).get('/api/organisations/me').set('Cookie', authCookie('ngo-1'))
  assert.equal(ngoProfile.status, 200)
  assert.equal(ngoProfile.body.organisation.id, 'org-ngo')

  const unauthorized = await request(app).get('/api/organisations/me').set('Cookie', authCookie('volunteer-1'))
  assert.equal(unauthorized.status, 403)

  const forged = await requestWithCsrf(request(app).patch('/api/organisations/me'))
    .set('Cookie', authCookie('donor-1'))
    .send({ verificationStatus: 'VERIFIED', name: 'Forged status' })
  assert.equal(forged.status, 400)
  assert.equal(organisations[0].verificationStatus, 'PENDING')
})

test('organisation owners edit profile and material changes reset verification details', async () => {
  const { app, organisations } = makeApp()
  const ngoUpdate = await requestWithCsrf(request(app).patch('/api/organisations/me'))
    .set('Cookie', authCookie('ngo-1'))
    .send({ phone: '+91-9000000022', city: 'Mumbai' })
  assert.equal(ngoUpdate.status, 200)
  assert.equal(ngoUpdate.body.organisation.phone, '+91-9000000022')

  organisations[0].verificationStatus = 'VERIFIED'
  organisations[0].verificationNote = null
  organisations[0].reviewedAt = new Date()
  organisations[0].reviewedById = 'admin-1'
  const change = await requestWithCsrf(request(app).patch('/api/organisations/me'))
    .set('Cookie', authCookie('donor-1'))
    .send({ latitude: 13.0, description: 'Updated profile' })
  assert.equal(change.status, 200)
  assert.equal(change.body.organisation.verificationStatus, 'PENDING')
  assert.equal(change.body.organisation.verificationNote, null)
  assert.equal(change.body.organisation.reviewedById, null)
  assert.equal(change.body.organisation.reviewedAt, null)
})

test('rejected organisation can resubmit and review details are cleared', async () => {
  const { app, organisations } = makeApp()
  const result = await requestWithCsrf(request(app).post('/api/organisations/me/resubmit'))
    .set('Cookie', authCookie('ngo-1'))
  assert.equal(result.status, 200)
  assert.equal(result.body.organisation.verificationStatus, 'PENDING')
  assert.equal(result.body.organisation.verificationNote, null)
  assert.equal(result.body.organisation.reviewedById, null)
  assert.equal(organisations[1].reviewedAt, null)
})

test('admin can approve or reject only current pending profile versions with a reason', async () => {
  const { app, organisations } = makeApp()
  const pendingVersion = organisations[0].updatedAt.toISOString()
  const noReason = await requestWithCsrf(request(app).patch('/api/admin/organisations/org-donor/verify'))
    .set('Cookie', authCookie('admin-1'))
    .send({ decision: 'REJECTED', expectedUpdatedAt: pendingVersion })
  assert.equal(noReason.status, 400)

  const rejected = await requestWithCsrf(request(app).patch('/api/admin/organisations/org-donor/verify'))
    .set('Cookie', authCookie('admin-1'))
    .send({ decision: 'REJECTED', reason: 'Please update the location evidence.', expectedUpdatedAt: pendingVersion })
  assert.equal(rejected.status, 200)
  assert.equal(rejected.body.organisation.verificationStatus, 'REJECTED')
  assert.equal(rejected.body.organisation.verificationNote, 'Please update the location evidence.')
  assert.equal(rejected.body.organisation.reviewedById, 'admin-1')
  assert.ok(rejected.body.organisation.reviewedAt)

  const attemptSecondReview = await requestWithCsrf(request(app).patch('/api/admin/organisations/org-donor/verify'))
    .set('Cookie', authCookie('admin-1'))
    .send({ decision: 'VERIFIED', expectedUpdatedAt: rejected.body.organisation.updatedAt })
  assert.equal(attemptSecondReview.status, 409)

  const staleVersion = organisations[1].updatedAt.toISOString()
  organisations[1].updatedAt = new Date()
  const stale = await requestWithCsrf(request(app).patch('/api/admin/organisations/org-ngo/verify'))
    .set('Cookie', authCookie('admin-1'))
    .send({ decision: 'VERIFIED', expectedUpdatedAt: staleVersion })
  assert.equal(stale.status, 409)

  const approvedVersion = organisations[1].updatedAt.toISOString()
  organisations[1].verificationStatus = 'PENDING'
  const approved = await requestWithCsrf(request(app).patch('/api/admin/organisations/org-ngo/verify'))
    .set('Cookie', authCookie('admin-1'))
    .send({ decision: 'VERIFIED', expectedUpdatedAt: approvedVersion })
  assert.equal(approved.status, 200)
  assert.equal(approved.body.organisation.verificationStatus, 'VERIFIED')
  assert.equal(approved.body.organisation.verificationNote, null)
})

test('admin lists are paginated and sanitized; non-admins cannot access admin endpoints', async () => {
  const { app } = makeApp()
  const denied = await request(app).get('/api/admin/users').set('Cookie', authCookie('donor-1'))
  assert.equal(denied.status, 403)

  const organisations = await request(app)
    .get('/api/admin/organisations?page=1&limit=1&role=NGO')
    .set('Cookie', authCookie('admin-1'))
  assert.equal(organisations.status, 200)
  assert.equal(organisations.body.items.length, 1)
  assert.equal(organisations.body.items[0].user.role, 'NGO')
  assert.equal(JSON.stringify(organisations.body).includes('passwordHash'), false)

  const users = await request(app)
    .get('/api/admin/users?role=DONOR')
    .set('Cookie', authCookie('admin-1'))
  assert.equal(users.status, 200)
  assert.equal(users.body.items.length, 1)
  assert.equal(JSON.stringify(users.body).includes('passwordHash'), false)
  assert.equal((await request(app).get('/api/admin/stats').set('Cookie', authCookie('admin-1'))).status, 200)
})

test('admin can activate and deactivate non-admin accounts but not admin or self', async () => {
  const { app, users } = makeApp()
  const self = await requestWithCsrf(request(app).patch('/api/admin/users/admin-1/status'))
    .set('Cookie', authCookie('admin-1'))
    .send({ isActive: false })
  assert.equal(self.status, 403)

  const otherAdmin = await requestWithCsrf(request(app).patch('/api/admin/users/admin-1/status'))
    .set('Cookie', authCookie('donor-1'))
    .send({ isActive: false })
  assert.equal(otherAdmin.status, 403)

  const protectedAdmin = await requestWithCsrf(request(app).patch('/api/admin/users/admin-2/status'))
    .set('Cookie', authCookie('admin-1'))
    .send({ isActive: false })
  assert.equal(protectedAdmin.status, 403)

  const deactivated = await requestWithCsrf(request(app).patch('/api/admin/users/donor-1/status'))
    .set('Cookie', authCookie('admin-1'))
    .send({ isActive: false })
  assert.equal(deactivated.status, 200)
  assert.equal(deactivated.body.user.isActive, false)
  assert.equal(JSON.stringify(deactivated.body).includes('passwordHash'), false)
  assert.equal((await request(app).get('/api/organisations/me').set('Cookie', authCookie('donor-1'))).status, 401)

  const activated = await requestWithCsrf(request(app).patch('/api/admin/users/donor-1/status'))
    .set('Cookie', authCookie('admin-1'))
    .send({ isActive: true })
  assert.equal(activated.status, 200)
  assert.equal(users[1].isActive, true)
})
