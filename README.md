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
