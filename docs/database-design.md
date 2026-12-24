# FoodBridge database design

FoodBridge uses PostgreSQL with Prisma ORM.

## Models

### User

| Field | Type | Notes |
|---|---|---|
| id | String | CUID primary key |
| name | String | Display name |
| email | String | Unique |
| passwordHash | String | BCrypt password hash |
| role | Role | Access role |
| isActive | Boolean | Defaults to true |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

### Organisation

| Field | Type | Notes |
|---|---|---|
| id | String | CUID primary key |
| userId | String | Unique foreign key to User |
| name | String | Organisation name |
| description | String? | Optional description |
| phone | String? | Optional phone number |
| address | String | Pickup or organisation address |
| city | String | City |
| latitude | Float | Location latitude |
| longitude | Float | Location longitude |
| verificationStatus | VerificationStatus | Defaults to PENDING |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

### VolunteerProfile

| Field | Type | Notes |
|---|---|---|
| id | String | CUID primary key |
| userId | String | Unique foreign key to User |
| phone | String? | Optional phone number |
| city | String | Volunteer city |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

### Donation

| Field | Type | Notes |
|---|---|---|
| id | String | CUID primary key |
| donorOrganisationId | String | Foreign key to the donor organisation |
| title | String | Donation title |
| description | String? | Optional description |
| foodType | FoodType | Vegetarian, non-vegetarian or mixed |
| totalQuantity | Int | Positive meal portion count |
| availableQuantity | Int | Zero through totalQuantity |
| imageUrl | String? | Optional image URL |
| pickupAddress | String | Pickup address |
| latitude | Float | Pickup latitude |
| longitude | Float | Pickup longitude |
| preparedAt | DateTime | Preparation time |
| pickupDeadline | DateTime | Must be after preparedAt |
| cancelledAt | DateTime? | Optional cancellation timestamp |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

### Claim

| Field | Type | Notes |
|---|---|---|
| id | String | CUID primary key |
| donationId | String | Foreign key to Donation |
| ngoOrganisationId | String | Foreign key to NGO Organisation |
| quantity | Int | Positive claimed meal portion count |
| status | ClaimStatus | Reserved, fulfilled or cancelled |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

### Delivery

| Field | Type | Notes |
|---|---|---|
| id | String | CUID primary key |
| claimId | String | Unique foreign key to Claim |
| volunteerId | String? | Optional assigned volunteer |
| status | DeliveryStatus | Delivery workflow status |
| pickupAt | DateTime? | Optional pickup timestamp |
| deliveredAt | DateTime? | Optional delivery timestamp |
| createdAt | DateTime | Creation timestamp |
| updatedAt | DateTime | Last update timestamp |

## Enums

- **Role:** DONOR, NGO, VOLUNTEER, ADMIN
- **VerificationStatus:** PENDING, VERIFIED, REJECTED
- **ClaimStatus:** RESERVED, FULFILLED, CANCELLED
- **DeliveryStatus:** REQUESTED, ASSIGNED, PICKED_UP, DELIVERED, CANCELLED
- **FoodType:** VEG, NON_VEG, MIXED

## Relationships

- A User has at most one Organisation.
- A User has at most one VolunteerProfile.
- An Organisation donates many Donations.
- An Organisation makes many Claims.
- A Donation has many Claims.
- A Claim has at most one Delivery.
- A VolunteerProfile has many Deliveries.
- A Delivery may be requested before a volunteer is assigned.

```mermaid
erDiagram
  User ||--o| Organisation : has
  User ||--o| VolunteerProfile : has
  Organisation ||--o{ Donation : donates
  Organisation ||--o{ Claim : makes
  Donation ||--o{ Claim : receives
  Claim ||--o| Delivery : creates
  VolunteerProfile ||--o{ Delivery : completes

  User {
    string id PK
    string name
    string email UK
    string passwordHash
    Role role
    boolean isActive
    datetime createdAt
    datetime updatedAt
  }
  Organisation {
    string id PK
    string userId FK,UK
    string name
    VerificationStatus verificationStatus
  }
  VolunteerProfile {
    string id PK
    string userId FK,UK
    string city
  }
  Donation {
    string id PK
    string donorOrganisationId FK
    string title
    FoodType foodType
    int totalQuantity
    int availableQuantity
    datetime pickupDeadline
  }
  Claim {
    string id PK
    string donationId FK
    string ngoOrganisationId FK
    int quantity
    ClaimStatus status
  }
  Delivery {
    string id PK
    string claimId FK,UK
    string volunteerId FK
    DeliveryStatus status
  }
```
