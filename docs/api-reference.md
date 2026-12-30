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

### `GET /api/organisations/me`

Requires an active, authenticated DONOR or NGO account. Returns that user's
organisation profile, review status, rejection note and review metadata.
Ownership is derived from the session; no organisation ID is accepted.

### `PATCH /api/organisations/me`

Requires an active, authenticated DONOR or NGO account. Accepts any non-empty
subset of `name`, `description`, `phone`, `address`, `city`, `latitude` and
`longitude`. Unknown and verification fields are rejected. Coordinates must
be within latitude `-90..90` and longitude `-180..180`. Changes to name,
phone, address, city or coordinates reset a verified profile to `PENDING` and
clear prior review metadata. Description-only edits do not change verification.

### `POST /api/organisations/me/resubmit`

Requires a rejected donor or NGO profile. Returns the profile to `PENDING` and
clears the previous rejection note, review timestamp and reviewer. Other
verification transitions are rejected.

### `GET /api/admin/organisations`

ADMIN only. Supports `page` (default 1), `limit` (default 20, maximum 100),
`search` (organisation/user name, email or city), `role` (`DONOR` or `NGO`)
and `verificationStatus` (`PENDING`, `VERIFIED` or `REJECTED`). Returns
sanitized user contact fields with pagination metadata.

### `PATCH /api/admin/organisations/:id/verify`

ADMIN only. Requires `decision` (`VERIFIED` or `REJECTED`) and
`expectedUpdatedAt` from the currently displayed organisation record. A
rejection also requires a non-empty `reason`. Only a pending profile matching
the submitted version can be reviewed. Review timestamp and administrator are
recorded; stale or already reviewed profiles return `409`.

### `GET /api/admin/users`

ADMIN only. Supports pagination, name/email `search`, `role`
(`DONOR`, `NGO`, `VOLUNTEER`, `ADMIN`) and `isActive` (`true` or `false`).
Password hashes are excluded.

### `PATCH /api/admin/users/:id/status`

ADMIN only. Accepts `{ "isActive": boolean }` to activate or deactivate a
non-admin user. User records are never deleted. Administrators cannot change
their own status or another administrator's status.

### `GET /api/admin/stats`

ADMIN only. Returns live totals for users, donor organisations, NGOs,
volunteers and pending organisation reviews.

### `POST /api/donations`

DONOR only. Requires an active, verified donor organisation. Creates a listing
with `availableQuantity` equal to `totalQuantity`. Clients cannot set the donor
organisation or available quantity. Preparation time must not be future;
pickup deadline must be future and later than preparation.

### `GET /api/donations`

NGO only. Lists currently available, active, verified-donor donations. Supports
`search`, `foodType`, `city`, `minAvailable`, `sort=newest|pickupDeadline`,
`page` and `limit`. Cancelled, expired and zero-availability listings are
excluded. Responses include only displayable organisation details.

### `GET /api/donations/mine`

DONOR only. Lists the authenticated donor organisation's full history,
including expired, cancelled and completed listings.

### `GET /api/donations/:id`

Authenticated donor, NGO or admin access is supported. Donors may read only
their own listing. NGOs may read only publicly discoverable listings. Admin
may read all listings for monitoring.

### `PATCH /api/donations/:id`

DONOR only. The listing must belong to the active authenticated organisation
and must be non-expired and non-cancelled. No reserved or fulfilled claim may
exist. Editing `totalQuantity` updates it together with `availableQuantity`.
Unknown fields such as `availableQuantity` and `donorOrganisationId` are
rejected.

### `PATCH /api/donations/:id/cancel`

DONOR only. Preserves the historical record and sets `cancelledAt`. Listings
with reserved or fulfilled claims or listings already expired cannot be
cancelled.

### `GET /api/admin/donations`

ADMIN only. Lists all donations with search, status filters and pagination.
Status is derived: `CANCELLED`, `COMPLETED`, `EXPIRED`, `FULLY_CLAIMED`,
`PARTIALLY_CLAIMED`, or `OPEN`.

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

Donor and NGO users can manage their own organisation profile from their
dashboard. Administrators can use `/admin/organisations` and `/admin/users`
to review profiles and manage non-admin account status.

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
