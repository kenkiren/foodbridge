# API reference

All routes use the same origin as the frontend. The Vite development server
proxies `/api` to Express. No CORS configuration is enabled.

## Security and common responses

- State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require an exact
  `Origin` match with `CLIENT_ORIGIN` and the header
  `X-Foodbridge-Request: 1`. Requests without either are rejected with `403`.
- Authentication uses the HTTP-only, `SameSite=Strict` cookie
  `foodbridge_token`. Cookies are `Secure` when `NODE_ENV=production`.
- JWTs use HS256 and expire after one hour. The token and password hash are
  never returned in a response body.
- Public registrations may select `DONOR`, `NGO` or `VOLUNTEER`; `ADMIN` is
  never accepted. New organisations are created with `PENDING` verification.
- Registration and login are rate limited. `429` indicates the caller should
  wait before retrying.

## Endpoints

### `POST /api/auth/register`

Creates a user and their role-specific profile in a Prisma transaction.
Registration is limited to five attempts per 15 minutes per IP address.

Common fields:

| Field | Type | Requirement |
|---|---|---|
| name | string | 2–100 characters |
| email | string | Valid email; trimmed and lowercased |
| password | string | At least 12 characters and at most 72 UTF-8 bytes |
| role | string | `DONOR`, `NGO` or `VOLUNTEER` |

Donor and NGO registrations also require `organisationName`, `address`,
`city`, `latitude` and `longitude`; `description` and `phone` are optional.
Volunteer registration requires `city`; `phone` is optional.
`isActive` and `verificationStatus` are not client-controlled.

Returns `201` with a sanitized user. Duplicate email returns `409`; invalid
input returns `400`.

### `POST /api/auth/login`

Accepts `email` and `password`. On success returns `200`, a sanitized user,
and sets the authentication cookie. Invalid credentials and disabled accounts
share a generic `401` response. Login is limited to five attempts per 15
minutes per IP address.

### `POST /api/auth/logout`

Clears the authentication cookie using its original path and security
attributes. Returns `200`.

### `GET /api/auth/me`

Requires a valid authentication cookie. Fetches the active user and current
role/profile information from PostgreSQL. Returns `401` when unauthenticated,
when the JWT is invalid or expired, or when the account has been disabled.

### `GET /api/health`

Returns API process health.

### `GET /api/health/db`

Executes a minimal database query and returns database health without
including connection details.

## Authorization middleware

Protected routes should include `authenticate` before `authorize('ROLE', ...)`.
Authentication reloads the current account and role from PostgreSQL for each
request. Donor and NGO business routes can additionally use
`requireVerifiedOrganisation`; pending or rejected organisations receive
`403`. This step defines the middleware only; it does not add business APIs.

## Frontend role destinations

After login, the client routes each role to its placeholder dashboard:

| Role | Route |
|---|---|
| DONOR | `/donor/dashboard` |
| NGO | `/ngo/dashboard` |
| VOLUNTEER | `/volunteer/dashboard` |
| ADMIN | `/admin/dashboard` |

The client checks the session through `/api/auth/me` after loading and refresh.
Unauthenticated users are redirected to `/login`; authenticated users with a
different role are shown `/unauthorized`.

## Error status codes

| Status | Meaning |
|---|---|
| 400 | Invalid request body |
| 401 | Missing, invalid or expired session; invalid credentials |
| 403 | Untrusted origin or insufficient role/verification |
| 409 | Email already registered |
| 429 | Registration or login rate limit exceeded |
| 500 | Unexpected server error |

## Development role walkthrough

After seeding, the fictional accounts include:

- Admin: `admin@foodbridge.demo`
- Donors: `annapurna@foodbridge.demo`, `sahyadri@foodbridge.demo`,
  `narmada@foodbridge.demo`
- NGOs: `hope@foodbridge.demo`, `dignity@foodbridge.demo`,
  `shakti@foodbridge.demo`
- Volunteers: `arjun@foodbridge.demo`, `meera@foodbridge.demo`,
  `kabir@foodbridge.demo`

The seed reads role passwords from `DEMO_ADMIN_PASSWORD`,
`DEMO_DONOR_PASSWORD`, `DEMO_NGO_PASSWORD` and
`DEMO_VOLUNTEER_PASSWORD` in the ignored local `server/.env`.
