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

Set `DATABASE_URL` and all `DEMO_*_PASSWORD` values in `server/.env`.
Keep real credentials and demo passwords out of source control.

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
