import 'dotenv/config'
import bcrypt from 'bcrypt'
import prisma from '../src/config/db.js'

const demoPasswords = {
  admin: process.env.DEMO_ADMIN_PASSWORD,
  donor: process.env.DEMO_DONOR_PASSWORD,
  ngo: process.env.DEMO_NGO_PASSWORD,
  volunteer: process.env.DEMO_VOLUNTEER_PASSWORD,
}

for (const [name, password] of Object.entries(demoPasswords)) {
  if (!password) {
    throw new Error(`Missing demo environment variable for ${name}`)
  }
}

const now = new Date()
const hoursFromNow = (hours) => new Date(now.getTime() + hours * 60 * 60 * 1000)
const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000)

async function upsertUser({ email, name, role, password, profile }) {
  const passwordHash = await bcrypt.hash(password, 12)
  const existing = await prisma.user.findUnique({ where: { email } })

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        name,
        role,
        passwordHash,
        isActive: true,
        ...profile,
      },
    })
  }

  return prisma.user.create({
    data: {
      name,
      email,
      role,
      passwordHash,
      ...profile,
    },
  })
}

async function ensureOrganisation(user, values) {
  const existing = await prisma.organisation.findUnique({
    where: { userId: user.id },
  })

  if (existing) {
    return prisma.organisation.update({
      where: { id: existing.id },
      data: values,
    })
  }

  return prisma.organisation.create({
    data: { userId: user.id, ...values },
  })
}

async function ensureVolunteerProfile(user, city, phone) {
  const existing = await prisma.volunteerProfile.findUnique({
    where: { userId: user.id },
  })

  if (existing) {
    return prisma.volunteerProfile.update({
      where: { id: existing.id },
      data: { city, phone },
    })
  }

  return prisma.volunteerProfile.create({
    data: { userId: user.id, city, phone },
  })
}

async function main() {
  await upsertUser({
    email: 'admin@foodbridge.demo',
    name: 'FoodBridge Admin',
    role: 'ADMIN',
    password: demoPasswords.admin,
  })

  const donorData = [
    {
      email: 'annapurna@foodbridge.demo',
      name: 'Annapurna Foods',
      orgName: 'Annapurna Community Kitchen',
      description: 'Fresh vegetarian meals shared with nearby communities.',
      phone: '+91-8000001001',
      address: '42 MG Road',
      city: 'Bengaluru',
      latitude: 12.9716,
      longitude: 77.5946,
      verificationStatus: 'VERIFIED',
    },
    {
      email: 'sahyadri@foodbridge.demo',
      name: 'Sahyadri Catering',
      orgName: 'Sahyadri Seva Catering',
      description: 'A catering team redistributing surplus event meals.',
      phone: '+91-8000001002',
      address: '18 FC Road',
      city: 'Pune',
      latitude: 18.5204,
      longitude: 73.8567,
      verificationStatus: 'VERIFIED',
    },
    {
      email: 'narmada@foodbridge.demo',
      name: 'Narmada Banquets',
      orgName: 'Narmada Banquet & Foods',
      description: 'Banquet surplus support for local family shelters.',
      phone: '+91-8000001003',
      address: '7 Vijay Nagar',
      city: 'Indore',
      latitude: 22.7196,
      longitude: 75.8577,
      verificationStatus: 'PENDING',
    },
  ]

  const donors = []
  for (const donor of donorData) {
    const user = await upsertUser({
      email: donor.email,
      name: donor.name,
      role: 'DONOR',
      password: demoPasswords.donor,
    })
    donors.push(
      await ensureOrganisation(user, {
        name: donor.orgName,
        description: donor.description,
        phone: donor.phone,
        address: donor.address,
        city: donor.city,
        latitude: donor.latitude,
        longitude: donor.longitude,
        verificationStatus: donor.verificationStatus,
      }),
    )
  }

  const ngoData = [
    ['hope@foodbridge.demo', 'Hope for Tomorrow', 'Hope Foundation Bengaluru', '12 Residency Road', 'Bengaluru', 12.9719, 77.5973, 'VERIFIED'],
    ['dignity@foodbridge.demo', 'Dignity Kitchen Network', 'Dignity Seva Network', '25 Deccan Gymkhana', 'Pune', 18.5203, 73.8494, 'VERIFIED'],
    ['shakti@foodbridge.demo', 'Shakti Community Centre', 'Shakti Community Welfare', '33 Rajwada', 'Indore', 22.7180, 75.8562, 'PENDING'],
  ]

  const ngos = []
  for (const [email, name, orgName, address, city, latitude, longitude, verificationStatus] of ngoData) {
    const user = await upsertUser({
      email,
      name,
      role: 'NGO',
      password: demoPasswords.ngo,
    })
    ngos.push(
      await ensureOrganisation(user, {
        name: orgName,
        description: 'A fictional Indian community organisation supporting food redistribution.',
        phone: `+91-800000${2000 + ngos.length}`,
        address,
        city,
        latitude,
        longitude,
        verificationStatus,
      }),
    )
  }

  const volunteerData = [
    ['arjun@foodbridge.demo', 'Arjun Rao', 'Bengaluru', '+91-9000001001'],
    ['meera@foodbridge.demo', 'Meera Joshi', 'Pune', '+91-9000001002'],
    ['kabir@foodbridge.demo', 'Kabir Khan', 'Indore', '+91-9000001003'],
  ]

  const volunteers = []
  for (const [email, name, city, phone] of volunteerData) {
    const user = await upsertUser({
      email,
      name,
      role: 'VOLUNTEER',
      password: demoPasswords.volunteer,
    })
    volunteers.push(await ensureVolunteerProfile(user, city, phone))
  }

  const donationSpecs = [
    ['Mixed lunch boxes', 'Fresh lunch packs for nearby shelters.', 'MIXED', 80, 'Bengaluru', '42 MG Road', 12.9716, 77.5946, 4, 10, 'open'],
    ['Vegetarian breakfast', 'Idli and sambar packs prepared this morning.', 'VEG', 60, 'Pune', '18 FC Road', 18.5204, 73.8567, 3, 9, 'open'],
    ['Rice meal portions', 'Hot rice meals from a wedding rehearsal.', 'VEG', 100, 'Indore', '7 Vijay Nagar', 22.7196, 75.8577, 5, 12, 'open'],
    ['Biryani boxes', 'Partially claimed biryani meal boxes.', 'NON_VEG', 60, 'Bengaluru', '42 MG Road', 12.9716, 77.5946, 2, 8, 'partial'],
    ['Sandwich platters', 'Vegetarian sandwich portions available in stages.', 'VEG', 50, 'Pune', '18 FC Road', 18.5204, 73.8567, 2, 7, 'partial'],
    ['Curry meal packs', 'Fully reserved meal boxes.', 'MIXED', 40, 'Indore', '7 Vijay Nagar', 22.7196, 75.8577, 1, 6, 'full'],
    ['Festival snack boxes', 'Fully reserved snack portions.', 'VEG', 70, 'Bengaluru', '42 MG Road', 12.9716, 77.5946, 1, 5, 'full'],
    ['Yesterday lunch packs', 'Expired surplus lunch portions retained for records.', 'VEG', 45, 'Pune', '18 FC Road', 18.5204, 73.8567, -30, -20, 'expired'],
    ['Evening snack trays', 'Expired buffet trays retained for records.', 'MIXED', 55, 'Indore', '7 Vijay Nagar', 22.7196, 75.8577, -26, -18, 'expired'],
    ['Delivered dinner boxes', 'Historic fulfilled dinner delivery.', 'MIXED', 48, 'Bengaluru', '42 MG Road', 12.9716, 77.5946, -48, -30, 'delivered'],
  ]

  const donations = []
  for (let index = 0; index < donationSpecs.length; index += 1) {
    const [title, description, foodType, totalQuantity, city, address, latitude, longitude, preparedOffset, deadlineOffset, scenario] =
      donationSpecs[index]
    const donor = donors[index % donors.length]
    const preparedAt = hoursFromNow(preparedOffset)
    const pickupDeadline = hoursFromNow(deadlineOffset)
    let availableQuantity = totalQuantity

    if (scenario === 'partial') availableQuantity = Math.floor(totalQuantity * 0.6)
    if (scenario === 'full' || scenario === 'delivered') availableQuantity = 0
    if (scenario === 'expired') availableQuantity = totalQuantity

    const existing = await prisma.donation.findFirst({
      where: { donorOrganisationId: donor.id, title },
    })

    const data = {
      title,
      description,
      foodType,
      totalQuantity,
      availableQuantity,
      pickupAddress: address,
      latitude,
      longitude,
      preparedAt,
      pickupDeadline,
    }

    const donation = existing
      ? await prisma.donation.update({ where: { id: existing.id }, data })
      : await prisma.donation.create({
          data: { donorOrganisationId: donor.id, ...data },
        })
    donations.push(donation)
  }

  async function ensureClaim(donation, ngo, quantity, status) {
    const existing = await prisma.claim.findFirst({
      where: { donationId: donation.id, ngoOrganisationId: ngo.id },
    })

    if (existing) {
      return prisma.claim.update({
        where: { id: existing.id },
        data: { quantity, status },
      })
    }

    return prisma.claim.create({
      data: {
        donationId: donation.id,
        ngoOrganisationId: ngo.id,
        quantity,
        status,
      },
    })
  }

  const partialOne = await ensureClaim(donations[3], ngos[0], 24, 'RESERVED')
  const partialTwo = await ensureClaim(donations[4], ngos[1], 20, 'FULFILLED')
  const fullOne = await ensureClaim(donations[5], ngos[2], 40, 'FULFILLED')
  const fullTwo = await ensureClaim(donations[6], ngos[0], 70, 'FULFILLED')
  const deliveredClaim = await ensureClaim(donations[9], ngos[0], 48, 'FULFILLED')

  async function ensureDelivery(claim, volunteerId, status, pickupAt, deliveredAt) {
    const existing = await prisma.delivery.findUnique({ where: { claimId: claim.id } })
    const data = { volunteerId, status, pickupAt, deliveredAt }

    if (existing) {
      return prisma.delivery.update({ where: { id: existing.id }, data })
    }

    return prisma.delivery.create({ data: { claimId: claim.id, ...data } })
  }

  await ensureDelivery(partialOne, null, 'REQUESTED', null, null)
  await ensureDelivery(partialTwo, volunteers[1].id, 'ASSIGNED', null, null)
  await ensureDelivery(fullOne, volunteers[2].id, 'PICKED_UP', hoursFromNow(-2), null)
  await ensureDelivery(fullTwo, volunteers[0].id, 'ASSIGNED', null, null)
  await ensureDelivery(deliveredClaim, volunteers[0].id, 'DELIVERED', daysAgo(2), daysAgo(1))

  const counts = {
    users: await prisma.user.count(),
    organisations: await prisma.organisation.count(),
    volunteerProfiles: await prisma.volunteerProfile.count(),
    donations: await prisma.donation.count(),
    claims: await prisma.claim.count(),
    deliveries: await prisma.delivery.count(),
  }

  console.log('FoodBridge seed completed.')
  console.log(JSON.stringify(counts))
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
