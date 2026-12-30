# FoodBridge

FoodBridge is a starter project for a food surplus redistribution platform.
This initial setup includes a React and Vite client and an Express API.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Install and run

Install dependencies in each application:

```sh
npm install
npm install --prefix client
npm install --prefix server
```

Copy `server/.env.example` to `server/.env` if you want to configure the API
port. The default is `5000`.

Start both applications from the project root:

```sh
npm run dev
```

The client runs at <http://localhost:5173> and proxies `/api` requests to the
server at <http://localhost:5000>. Check the API directly at
<http://localhost:5000/api/health>.

## PostgreSQL and Prisma

Create a dedicated local PostgreSQL database named `foodbridge_db`, then copy
the example environment file and configure the local connection:

```sh
copy server\.env.example server\.env
```

Set `DATABASE_URL`, a locally generated `JWT_SECRET` (at least 32 bytes), and
all `DEMO_*_PASSWORD` values in `server/.env`. Set `CLIENT_ORIGIN` to the exact
frontend origin when it differs from `http://localhost:5173`. Keep real
credentials, JWT secrets and demo passwords out of source control.

Generate a JWT secret locally with
`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
and copy its output into `server/.env`.

Run database setup from the server directory:

```sh
cd server
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run prisma:studio
```

Database health is available at
<http://localhost:5000/api/health/db>. Database design details are in
[docs/database-design.md](docs/database-design.md).

## Authentication and API tests

Start both applications with `npm run dev` from the project root. Public
account registration, login and logout are available at `/api/auth/register`,
`/api/auth/login` and `/api/auth/logout`; `/api/auth/me` returns the current
cookie-authenticated account. State-changing API requests must come from the
configured `CLIENT_ORIGIN` and include `X-Foodbridge-Request: 1`. The frontend
Axios client adds this header and uses HTTP-only cookies automatically.

Run the API integration tests (they use an in-memory Prisma mock and do not
modify the development database) and frontend authentication tests with:

```sh
npm test --prefix server
npm test --prefix client
npm run lint --prefix client
npm run build --prefix client
```

The development seed creates demo accounts for an admin, donor, NGO and
volunteers. Set the corresponding demo password variables in `server/.env`
before seeding; use the generated accounts to exercise the four role-specific
dashboard routes. See [docs/api-reference.md](docs/api-reference.md) for
request fields, cookie behavior and authorization details.

## Donation management

Verified donors can publish and manage listings at `/donor/donations`, create
at `/donor/donations/new`, edit `/donor/donations/:id/edit`, and view history
through `/donor/donations/:id`. NGOs browse active listings at
`/ngo/donations`, and admins monitor all listings at `/admin/donations`.

Donation quantities, deadlines and statuses are derived from PostgreSQL data.
Donor-provided food details are prototype information and are not independently
verified food safety information.

## Organisation and admin management

Apply additive database changes with:

```sh
npm run prisma:migrate:deploy --prefix server
```

Donors and NGOs can update their profile from their dashboard
or visit `/donor/organisation` and `/ngo/organisation`. Admin users can review
organisations at `/admin/organisations`, manage non-admin account status at
`/admin/users`, and see live counts at `/admin/dashboard`. Reviews are tied to
the profile version shown in the admin list; refresh the list if a profile
changes while it is under review.

The corresponding APIs are documented in
[docs/api-reference.md](docs/api-reference.md). API tests use mocked Prisma
delegates and do not alter local seeded records.
