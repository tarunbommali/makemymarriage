# Make My Marriage
## Database Design Document

**Version:** V1.0  
**Database:** MongoDB Atlas  
**ODM:** Mongoose  
**Validation:** Zod + Mongoose  
**Primary Tenant:** Wedding  
**Status:** Database Design Baseline  

---

# 1. Purpose

See the [PRD](PRD.md) for V1 scope, [System Design](SYSTEM_DESIGN.md) for application architecture, and [API Design](API_DESIGN.md) for HTTP contracts.

This document defines the complete MongoDB data model for **Make My Marriage V1.0**.

It covers:

* Collections and boundaries
* Entity relationships
* Embedded vs. referenced data decisions
* Detailed collection schemas and field rationales
* Compound, unique, partial, and TTL indexes
* Uniqueness constraints and optimistic concurrency
* Tenant isolation (`weddingId` scoping)
* Authentication, session, and password-reset storage
* Guest invitation tokens and embedded **per-event RSVPs**
* Wedding-member invitations
* Vendor balance aggregation and integer-paise money storage
* Staged photo upload lifecycle (`PENDING` → `READY` → `DELETED`)
* Bulk email jobs and lightweight rate-limiting storage
* Deletion strategy, transactions, and referential integrity rules

Detailed Mongoose implementation files and exact REST API payloads will be defined in the API Design and Application Design documents.

---

# 2. Database Design Principles

## 2.1 Wedding is the Tenant

Almost every private domain entity belongs strictly to a Wedding:

```text
Event        → weddingId
Task         → weddingId
Guest        → weddingId
Vendor       → weddingId
Expense      → weddingId
Photo        → weddingId
EmailJob     → weddingId
```

Every private query must include the authenticated user's `weddingId`.

## 2.2 Do Not Create One Giant Wedding Document

Avoid embedding unbounded arrays inside `Wedding`:

```javascript
// AVOID
Wedding {
  guests: [1000 guests],
  photos: [5000 photos],
  tasks: [...],
  events: [...],
  expenses: [...],
  vendors: [...]
}
```

Large and continuously growing collections belong in separate MongoDB collections.

## 2.3 Embed Small Bounded Configuration

Information with a strict 1:1 relationship to a Wedding is embedded directly:

```text
Wedding
├── location
├── website settings
├── gallery settings
└── livestream settings
```

These objects are small, bounded, and loaded together with the Wedding.

## 2.4 Reference Growing Data

Use separate collections with `weddingId` references for:

* Events
* Tasks
* Guests
* Vendors
* Expenses
* Photos
* Memberships & Member Invitations
* Email Jobs

## 2.5 Denormalize Only When Useful

For V1, avoid maintaining synchronized summary counters such as `wedding.totalGuests`, `wedding.completedTasks`, `wedding.totalExpenses`, or `vendor.totalPaidPaise`. These can be calculated cleanly from indexed collections and aggregations at V1 scale.

---

# 3. Collection Overview

The V1 database contains **14 primary collections**:

```text
users
sessions
password_reset_tokens

weddings
wedding_memberships
wedding_member_invitations

events
tasks

guests

vendors
expenses

photos

email_jobs
rate_limits
```

There is intentionally **no separate collection** for:

* Wedding Website
* Gallery Configuration
* Livestream
* Guest Invitations
* RSVPs

because each has a natural 1:1 or bounded relationship with an existing entity.

---

# 4. High-Level Relationship Diagram

```text
                               User
                                │
                 ┌──────────────┴──────────────┐
                 │                             │
              Session                  WeddingMembership
                                               │
                                               ▼
                                            Wedding
                                   (Location, Website, Gallery,
                                    Livestream embedded)
                                               │
                 ┌───────────┬─────────────────┼─────────────────┐
                 │           │                 │                 │
                 ▼           ▼                 ▼                 ▼
               Event       Guest             Vendor           Expense
                 │           │                 │                 │
                 │    (Invitation Token +      └───────┐         │
                 │     Per-Event RSVPs                 │         │
                 ▼     embedded)                       ▼         │
               Task                                 Expense ◄────┘


                                            Wedding
                                               │
                                    ┌──────────┴──────────┐
                                    ▼                     ▼
                                  Photo               EmailJob
                                    │
                                    ▼
                             Cloudflare R2
```

---

# 5. ID Strategy

MongoDB `ObjectId` (`_id`) is used for all internal entities. We do not use auto-increment numeric IDs or UUIDs for internal database keys.

Publicly shared resources use cryptographically random secret tokens rather than `ObjectId`s:

* Guest invitation → 32-byte random secret token
* Gallery / QR access → stable HMAC-derived secret token backed by a random per-wedding seed (stored hashed for lookup)
* Password reset → random secret token (stored hashed)
* Session → random secret token (stored hashed)
* Wedding website → human-readable unique `slug`

---

# 6. Common Fields

Most collections include Mongoose-managed timestamps:

```javascript
{
  _id: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

Wedding-owned entities additionally include:

```javascript
{
  weddingId: ObjectId
}
```

---

# 7. Users Collection

## Collection: `users`

Represents authenticated Wedding Members. Guests never appear in this collection.

```javascript
User {
  _id: ObjectId,

  name: String,

  email: String,
  emailNormalized: String,

  passwordHash: String,

  createdAt: Date,
  updatedAt: Date
}
```

## Email Normalization

Always retain both `email` (display) and `emailNormalized` (lookup/uniqueness). Normalization trims whitespace and converts to lowercase. Do not apply provider-specific rules such as Gmail dot stripping.

## Indexes

```javascript
unique(emailNormalized)
```

---

# 8. Important Authentication Tradeoff

V1 intentionally does **not require email verification**. Signup activates the account immediately to reduce family onboarding friction. Password-reset flows still require control of the registered email inbox.

---

# 9. Sessions Collection

## Collection: `sessions`

Used for server-side authentication sessions.

```javascript
Session {
  _id: ObjectId,

  userId: ObjectId,

  tokenHash: String,

  expiresAt: Date,

  createdAt: Date,
  lastUsedAt: Date?
}
```

---

# 10. Session Token Strategy

Generate a cryptographically random token. Store the raw token only in the `mmm_session` browser cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production). Store its SHA-256 digest (`tokenHash`) in MongoDB. Look up each request by digest and require `expiresAt` to be in the future even if the TTL index has yet to remove the record.

---

# 11. Session Indexes

```javascript
unique(tokenHash)
index(userId)
TTL(expiresAt)
```

MongoDB's TTL index automatically purges expired sessions.

---

# 12. Password Reset Tokens

## Collection: `password_reset_tokens`

```javascript
PasswordResetToken {
  _id: ObjectId,

  userId: ObjectId,

  tokenHash: String,

  expiresAt: Date,
  usedAt: Date?,

  createdAt: Date
}
```

## Indexes

```javascript
unique(tokenHash)
index(userId)
TTL(expiresAt)
```

Reset tokens must be cryptographically random, short-lived, and single-use (`usedAt` set upon completion).

---

# 13. Weddings Collection

## Collection: `weddings`

Central tenant collection with embedded 1:1 configuration.

```javascript
Wedding {
  _id: ObjectId,

  brideName: String,
  groomName: String,

  title: String?,
  description: String?,

  weddingDate: String,        // "YYYY-MM-DD"
  timeZone: String,           // Default "Asia/Kolkata"

  coverImageObjectKey: String?,

  location: {
    formattedAddress: String?,
    city: String?,
    state: String?,
    country: String?,
    latitude: Number?,
    longitude: Number?,
    googlePlaceId: String?
  },

  website: {
    slug: String,
    theme: "CLASSIC" | "MINIMAL" | "MODERN",
    isPublished: Boolean,
    welcomeMessage: String?
  },

  gallery: {
    tokenSeed: String?,        // Random per-wedding seed, excluded from regular reads
    tokenHash: String?,        // SHA-256 of the derived token, used for lookup
    isEnabled: Boolean,
    guestUploadsEnabled: Boolean
  },

  livestream: {
    youtubeUrl: String?,
    isEnabled: Boolean
  },

  createdByUserId: ObjectId,
  membershipRevision: Number?, // Internal counter for serializing membership changes
  deletedAt: Date?,

  createdAt: Date,
  updatedAt: Date
}
```

---

# 14. Wedding Date

Store the primary wedding date as a **date-only string** (`YYYY-MM-DD`, e.g., `2027-02-14`) rather than a UTC timestamp. This prevents timezone conversions from shifting the wedding date by one day.

---

# 15. Wedding Timezone

Store an explicit IANA timezone (e.g., `Asia/Kolkata`) so event timestamps render consistently for all family members and guests regardless of where they travel from.

---

# 16. Wedding Location

Embedded inside `Wedding` because it has a strict 1:1 relationship. Storing structured fields (`city`, `state`, `latitude`, `longitude`, `googlePlaceId`) powers display, map links, and default nearby searches in Google Places Vendor Discovery.

---

# 17. Wedding Website Data

Embedded as `wedding.website` (`slug`, `theme`, `isPublished`, `welcomeMessage`) because each wedding has exactly one website.

---

# 18. Wedding Slug

Generated at wedding creation (e.g., `akshay-princi-14022027`), with numeric suffixes (`-2`) on collision. Once created, the slug remains immutable even if couple names or dates are edited later, preventing broken shared links.

```javascript
unique(website.slug)
```

---

# 19. Wedding Gallery Configuration

Embedded as `wedding.gallery`. Wedding creation initializes both flags to `false`. Phase 6 sets `tokenSeed` and `tokenHash` on first enablement. Both fields are excluded from regular reads and all API payloads.

---

# 20. Gallery Token

To reissue the same URL for organizer sharing and QR downloads, derive the base64url token with HMAC-SHA-256 over the wedding ID and a cryptographically random 32-byte per-wedding seed using a dedicated Phase 6 `GALLERY_TOKEN_SECRET`. Persist the seed and SHA-256 digest of the derived token. Retain the deployment secret and seed across backups and redeployments. Disabling and re-enabling sharing preserves both. Guest access requires a matching digest, an enabled gallery, and an active wedding. The secret is separate from `SECURITY_HMAC_SECRET`.

```javascript
unique(gallery.tokenHash) WHERE gallery.tokenHash is a string
```

---

# 21. Livestream Data

Embedded as `wedding.livestream` (`youtubeUrl`, `isEnabled`). No separate livestream collection is needed.

---

# 22. Wedding Indexes

```javascript
unique(website.slug)
unique(gallery.tokenHash) WHERE gallery.tokenHash is a string
index(createdAt)
```

No MongoDB geospatial index is needed in V1 because nearby vendor discovery is delegated to Google Places.

---

# 23. Wedding Memberships

## Collection: `wedding_memberships`

```javascript
WeddingMembership {
  _id: ObjectId,

  userId: ObjectId,
  weddingId: ObjectId,

  role: "ADMIN" | "MANAGER",

  joinedAt: Date,

  createdAt: Date,
  updatedAt: Date
}
```

---

# 24. Why Membership is Separate

Keeping `WeddingMembership` separate from `User` models the domain cleanly and allows future multi-wedding support (e.g., wedding planners or users attending/managing multiple family weddings) without redesigning the schema.

---

# 25. Membership Constraints

V1 enforces **one User → one Wedding** via `unique(userId)` alongside `unique(weddingId, userId)`.

---

# 26. Membership Indexes

```javascript
unique(userId)
unique(weddingId, userId)
index(weddingId, role)
```

---

# 27. Membership Integrity

Application services must enforce:

* A wedding must always have at least one `ADMIN`.
* `MANAGER` users cannot invite, remove, or change roles of members.
* A user cannot join a second wedding in V1.
* Removing a member immediately revokes workspace access.
* Removal and demotion transactions must serialize on the same wedding document before counting its Admins, so concurrent requests cannot both pass the last-Admin check.

---

# 28. Wedding Member Invitations

## Collection: `wedding_member_invitations`

```javascript
WeddingMemberInvitation {
  _id: ObjectId,

  weddingId: ObjectId,

  email: String,
  emailNormalized: String,

  role: "ADMIN" | "MANAGER",

  tokenHash: String,

  status: "PENDING" | "ACCEPTED" | "REVOKED",

  invitedByUserId: ObjectId,
  acceptedByUserId: ObjectId?,

  expiresAt: Date,
  acceptedAt: Date?,

  createdAt: Date,
  updatedAt: Date
}
```

Expired status is derived at runtime (`status === "PENDING" && expiresAt < now`).

---

# 29. Member Invitation Indexes

```javascript
unique(tokenHash)
index(weddingId, status)
index(emailNormalized)
index(expiresAt)
unique(weddingId, emailNormalized) WHERE status = "PENDING"
```

---

# 30. Invitation Acceptance

Validating the token, verifying expiry and email, ensuring no existing membership, creating `WeddingMembership`, and marking the invitation `ACCEPTED` must execute atomically inside a MongoDB transaction.

---

# 31. Events Collection

## Collection: `events`

```javascript
Event {
  _id: ObjectId,

  weddingId: ObjectId,

  name: String,
  type: "ROKA" | "ENGAGEMENT" | "MEHENDI" | "HALDI" | "SANGEET" | "COCKTAIL" | "WEDDING" | "RECEPTION" | "CUSTOM",

  startsAt: Date,
  endsAt: Date?,

  venueName: String?,
  address: String?,
  mapUrl: String?,

  description: String?,
  dressCode: String?,

  coverImageObjectKey: String?,

  isPublic: Boolean,           // Default false; Phase 5 public website listing
  archivedAt: Date?,
  revision: Number,           // Default 0; incremented on edits and archive

  createdAt: Date,
  updatedAt: Date
}
```

---

# 32. Event Type & Starter Task Templates

`name` is free-form while `type` maps to Indian wedding presets. When a user opts into starter task templates during event creation, the `Tasks` service reads a static template registry keyed by `type` and bulk-inserts editable tasks linked to the new `eventId`. No extra collection is needed for templates.

---

# 33. Event Timestamps

`startsAt` and `endsAt` are stored as UTC `Date` objects and rendered using `Wedding.timeZone`.

---

# 34. Event Deletion

Because events are referenced by tasks, guests, vendors, expenses, and photos, events are **archived** (`archivedAt`) rather than hard-deleted. Archived events are hidden from active planning and future invitations while preserving historical references.

---

# 35. Event Indexes

```javascript
index(weddingId, startsAt)
index(weddingId, archivedAt)
```

---

# 36. Tasks Collection

## Collection: `tasks`

```javascript
Task {
  _id: ObjectId,

  weddingId: ObjectId,

  title: String,
  description: String?,

  assignedMembershipId: ObjectId?,
  eventId: ObjectId?,

  dueDate: Date?,

  priority: "LOW" | "MEDIUM" | "HIGH",
  status: "TODO" | "IN_PROGRESS" | "COMPLETED",

  completedAt: Date?,
  revision: Number,           // Default 0; incremented on edits

  createdAt: Date,
  updatedAt: Date
}
```

---

# 37. Why Assign to Membership Instead of User

Referencing `assignedMembershipId` explicitly ties the assignment to that person's membership in the current wedding and simplifies same-wedding validation.

---

# 38. Task Integrity Rules

Services must validate that `assignedMembershipId` and `eventId` (when provided) belong to the same `weddingId`. WhatsApp task delegation (`wa.me`) is generated client-side from task fields and requires no extra database columns.

---

# 39. Task Indexes

```javascript
index(weddingId, status)
index(weddingId, dueDate)
index(weddingId, assignedMembershipId, status)
index(weddingId, eventId)
```

---

# 40. Task Deletion

Tasks are leaf-level operational records and may be hard-deleted.

---

# 41. Guests Collection

## Collection: `guests`

Each `Guest` document represents **one family/household invitation** (not every individual family member).

```javascript
Guest {
  _id: ObjectId,

  weddingId: ObjectId,

  name: String,

  email: String?,
  emailNormalized: String?,

  phone: String?,
  phoneNormalized: String?,   // Digits-only helper for CSV dedupe & wa.me links

  maxGuests: Number,

  invitedEventIds: [ObjectId],

  notes: String?,

  invitationToken: String,    // Stable 32-byte share secret; excluded from default reads
  invitationSentAt: Date?,
  lastReminderSentAt: Date?,
  reminderCount: Number,

  // Overall derived status for fast Pending filtering
  rsvpStatus: "PENDING" | "ATTENDING" | "NOT_ATTENDING",

  // Embedded per-event RSVP responses
  eventRsvps: [
    {
      eventId: ObjectId,
      status: "PENDING" | "ATTENDING" | "NOT_ATTENDING",
      attendingCount: Number?, // 1..maxGuests if ATTENDING; 0 if NOT_ATTENDING; null if PENDING
      updatedAt: Date?
    }
  ],

  rsvpUpdatedAt: Date?,
  __v: Number,                // Optimistic concurrency key

  createdAt: Date,
  updatedAt: Date
}
```

---

# 42. Why Invitation & Per-Event RSVP Data Live on Guest

In V1, one `Guest` has one stable invitation link and a small, bounded list of invited events (typically 1–10). Embedding `invitationToken`, email-tracking metadata, and `eventRsvps[]` directly inside `Guest` makes RSVP submissions atomic and avoids join collections.

---

# 43. Guest Invitation Token

Generated as a cryptographically random 32-byte secret upon Guest creation so organizers can copy, email, or share the exact same URL via WhatsApp without it changing.

* Stored with a unique index on `invitationToken`.
* Excluded from default reads and standard CRUD projections (`select: false`).
* Never logged in application logs.
* Retrieved only via explicit wedding-scoped projection when the organizer requests the sharing link or sends an invitation.

---

# 44. Per-Event RSVP Model

When a guest is invited to events `[Haldi, Wedding, Reception]`, `eventRsvps` tracks each function independently:

```javascript
eventRsvps: [
  { eventId: haldiId,     status: "NOT_ATTENDING", attendingCount: 0, updatedAt: ... },
  { eventId: weddingId,   status: "ATTENDING",     attendingCount: 2, updatedAt: ... },
  { eventId: receptionId, status: "ATTENDING",     attendingCount: 4, updatedAt: ... }
]
```

The top-level `rsvpStatus` is updated atomically alongside `eventRsvps`:

* `"ATTENDING"` if the guest is attending at least one invited event.
* `"NOT_ATTENDING"` if the guest declined all invited events.
* `"PENDING"` if the guest has not yet responded.

---

# 45. RSVP Constraints & Concurrency

For every event in `eventRsvps`:

* If `status === "ATTENDING"`: $1 \le \text{attendingCount} \le \text{maxGuests}$
* If `status === "NOT_ATTENDING"`: $\text{attendingCount} = 0$
* If `status === "PENDING"`: $\text{attendingCount} = \text{null}$

RSVP writes condition on `(_id, weddingId, invitationToken, __v)` and current `maxGuests`, incrementing `__v` atomically to prevent lost updates between organizer edits and guest submissions.

---

# 46. Event-Level Invitations

Because the number of wedding events is small and bounded, `invitedEventIds: [ObjectId]` is embedded directly on `Guest`. No `guest_event_invitations` join collection is required.

---

# 47. Guest Indexes & CSV/WhatsApp Helpers

```javascript
unique(invitationToken)
index(weddingId, rsvpStatus)
index(weddingId, name)
index(weddingId, emailNormalized)
index(weddingId, phoneNormalized)
index(weddingId, invitedEventIds)
```

* `phoneNormalized` (digits only) supports fast duplicate detection during bulk CSV/Excel imports and clean `wa.me` link generation.
* Guest email is **not** globally unique, since multiple invitations may share a household email.

---

# 48. Guest Deletion

Guests may be hard-deleted. Deleting a Guest immediately invalidates their invitation link and cancels any `PENDING` `email_jobs` associated with that `guestId`.

---

# 49. Vendors Collection

## Collection: `vendors`

```javascript
Vendor {
  _id: ObjectId,

  weddingId: ObjectId,

  name: String,
  category: String,

  contactPerson: String?,
  phone: String?,
  email: String?,
  address: String?,
  website: String?,

  totalAgreedCostPaise: Number?,

  eventIds: [ObjectId],

  notes: String?,

  source: "MANUAL" | "GOOGLE_PLACES",
  googlePlaceId: String?,

  archivedAt: Date?,

  createdAt: Date,
  updatedAt: Date
}
```

---

# 50. Money Storage

Never store monetary values as floating-point rupees. Store **integer paise** (`totalAgreedCostPaise`, `amountPaise`):

$$\text{₹1,234.50} = 123450 \text{ paise}$$

---

# 51. Vendor Event Relationship

`eventIds: [ObjectId]` is embedded on `Vendor` since a vendor works at a small, bounded number of events.

---

# 52. Google Places Vendors

When an organizer clicks **Add to My Vendors** on a Google Places result, relevant fields are copied into an internal `Vendor` document with `source: "GOOGLE_PLACES"` and `googlePlaceId`. The record then operates independently of Google Places availability.

---

# 53. Vendor Indexes & Balance Aggregation

```javascript
index(weddingId, category)
index(weddingId, archivedAt)
unique(weddingId, googlePlaceId) WHERE googlePlaceId != null
```

**Automatic Paid vs. Balance Due:** Computed dynamically via MongoDB aggregation over `expenses` rather than storing a denormalized counter:

$$\text{totalPaidPaise} = \sum \text{Expense.amountPaise} \quad (\text{for matching } \text{weddingId}, \text{vendorId})$$

$$\text{balanceDuePaise} = \text{totalAgreedCostPaise} - \text{totalPaidPaise}$$

---

# 54. Vendor Deletion

Vendors are **archived** (`archivedAt`) rather than hard-deleted so historical `Expense` records referencing `vendorId` remain intact.

---

# 55. Expenses Collection

## Collection: `expenses`

```javascript
Expense {
  _id: ObjectId,

  weddingId: ObjectId,

  title: String,
  amountPaise: Number,
  currency: "INR",

  expenseDate: Date,
  category: String,

  eventId: ObjectId?,
  vendorId: ObjectId?,

  notes: String?,

  createdByMembershipId: ObjectId,

  createdAt: Date,
  updatedAt: Date
}
```

---

# 56. Expense Categories

Supported V1 categories: `VENUE`, `CATERING`, `PHOTOGRAPHY`, `VIDEOGRAPHY`, `DECORATION`, `CLOTHING`, `JEWELLERY`, `ENTERTAINMENT`, `INVITATIONS`, `GIFTS`, `TRAVEL`, `MAKEUP`, `OTHER`.

---

# 57. Expense Integrity

Services must verify that `eventId`, `vendorId`, and `createdByMembershipId` all belong to the same `weddingId`.

---

# 58. Expense Indexes

```javascript
index(weddingId, expenseDate)
index(weddingId, category)
index(weddingId, eventId)
index(weddingId, vendorId)
```

---

# 59. Expense Deletion

Expenses are leaf-level financial entries and may be hard-deleted in V1.

---

# 60. Photos Collection (Staged Upload Lifecycle)

## Collection: `photos`

Stores photo metadata only. Actual image binaries reside in Cloudflare R2.

```javascript
Photo {
  _id: ObjectId,

  weddingId: ObjectId,
  eventId: ObjectId?,

  uploadKey: String,          // Unique server-issued staging key (idempotency)
  objectKey: String,          // Staging key while PENDING; replaced atomically with final key when READY
  status: "PENDING" | "READY" | "DELETED",
  expiresAt: Date,            // Presigned PUT expiry (confirmation accepts +24h window)

  originalFilename: String?,
  mimeType: String,
  sizeBytes: Number,

  uploaderType: "MEMBER" | "GUEST",
  uploadedByMembershipId: ObjectId?,

  createdAt: Date,            // Reservation time; stable cursor pagination key
  updatedAt: Date
}
```

---

# 61. Photo Upload Ownership

* Authenticated member upload: `uploaderType = "MEMBER"`, `uploadedByMembershipId = membership._id`.
* Guest QR/link upload: `uploaderType = "GUEST"`, `uploadedByMembershipId = null`.

---

# 62. R2 Object Keys & Tombstone Deletion

* Never persist expiring signed URLs; store only `objectKey` (e.g., `weddings/{weddingId}/gallery/{randomFileId}.jpg`).
* **Tombstone Deletion:** When deleting a photo, delete the R2 object first, then transition metadata to `status: "DELETED"` rather than physically removing the row. This prevents late upload confirmations from resurrecting deleted photos.
* Do **not** attach a TTL index that drops `PENDING` or `DELETED` metadata before a future R2 orphan-reconciliation job cleans up abandoned objects.

---

# 63. Photo Indexes

```javascript
unique(objectKey)
unique(uploadKey)
index(weddingId, status, createdAt DESC, _id DESC)
index(weddingId, status, eventId, createdAt DESC, _id DESC)
```

Only `status: "READY"` documents enter gallery queries.

---

# 64. Concurrent Upload Confirmations

Concurrent confirmation requests copy the verified staging object (pinned by ETag) to distinct final keys and compete for a single atomic `PENDING → READY` update. Losing copies are deleted from R2; staging cleanup after success is best-effort.

---

# 65. Cover Images

Wedding and Event cover images live in R2 under `weddings/{weddingId}/covers/` and `weddings/{weddingId}/events/` and are referenced via `coverImageObjectKey` directly on `Wedding` / `Event` rather than creating `Photo` documents.

---

# 66. Email Jobs Collection

## Collection: `email_jobs`

Used exclusively for asynchronous bulk email campaigns (guest invitations and RSVP reminders). Single transactional emails (password reset, single member invite) send synchronously.

---

# 67. Email Job Schema

```javascript
EmailJob {
  _id: ObjectId,

  weddingId: ObjectId,

  type: "GUEST_INVITATION" | "RSVP_REMINDER",

  guestId: ObjectId,
  recipientEmail: String,

  status: "PENDING" | "PROCESSING" | "SENT" | "FAILED" | "CANCELLED",

  batchId: String?,
  idempotencyKey: String,

  attempts: Number,
  nextAttemptAt: Date?,

  lockedAt: Date?,
  lockId: String?,

  sentAt: Date?,
  providerMessageId: String?,
  lastError: String?,

  createdAt: Date,
  updatedAt: Date
}
```

---

# 68. Why One Job Per Email

Storing one `EmailJob` per recipient (e.g., 500 documents for 500 guests) isolates failures, simplifies individual retries, enables exact progress tracking, and protects against duplicate sends.

---

# 69. Email Batch ID

Bulk sends attach a shared `batchId` to all created jobs, allowing campaign progress to be queried via `GROUP BY status WHERE batchId = X` without needing a separate `email_batches` collection.

---

# 70. Email Idempotency

Each job carries a unique `idempotencyKey` (combining `guestId`, `type`, and campaign identifier) to prevent accidental duplicate queuing.

---

# 71. Email Job Indexes

```javascript
unique(idempotencyKey)
index(status, nextAttemptAt, createdAt)
index(weddingId, status)
index(batchId)
index(guestId)
```

---

# 72. Email Job Claiming

Vercel Cron workers atomically claim jobs (`findOneAndUpdate` from `PENDING` to `PROCESSING` with `lockedAt` and `lockId`) in small batches of 25–50 so overlapping cron executions never double-send.

---

# 73. Recovering Stuck Jobs

Jobs stuck in `PROCESSING` with `lockedAt < now - 15 minutes` (e.g., due to a serverless timeout) become eligible for reclamation and retry.

---

# 74. Retry Policy

Up to 3 attempts (`Attempt 1 → immediate`, `Attempt 2 → +5m`, `Attempt 3 → +30m`), after which the job is marked `FAILED`.

---

# 75. Email Job Cleanup

Completed (`SENT` / `FAILED`) jobs older than 30–90 days may be purged periodically in a future maintenance task to prevent unbounded collection growth.

---

# 76. Rate Limits Collection

## Collection: `rate_limits`

Lightweight MongoDB-backed rate-limit counters for authentication, public per-event RSVP writes, and public gallery upload requests.

```javascript
RateLimit {
  _id: ObjectId,

  keyHash: String,            // HMAC-hashed scope + IP or invitation token
  count: Number,
  expiresAt: Date
}
```

---

# 77. Rate Limit Indexes & Key Strategy

```javascript
unique(keyHash)
TTL(expiresAt)
```

Keys use HMAC-SHA-256 with `SECURITY_HMAC_SECRET`, so raw IP addresses and invitation tokens are never persisted in rate-limit records. Token validation and capacity checks execute before consuming shared rate-limit capacity.

---

# 78. Embedded Configuration Decisions

No separate collections exist for:

* **RSVPs:** Embedded as `eventRsvps[]` inside `Guest` (bounded by wedding event count).
* **Wedding Website:** Embedded as `Wedding.website` (1:1).
* **Gallery Config:** Embedded as `Wedding.gallery` (1:1).
* **Livestream:** Embedded as `Wedding.livestream` (1:1).

---

# 79. Relationship Summary

| Parent | Child / Reference | Relationship |
| :--- | :--- | :--- |
| User | Session | 1:N |
| User | WeddingMembership | 1:1 in V1 |
| Wedding | WeddingMembership | 1:N |
| Wedding | MemberInvitation | 1:N |
| Wedding | Event | 1:N |
| Wedding | Task | 1:N |
| Wedding | Guest | 1:N |
| Wedding | Vendor | 1:N |
| Wedding | Expense | 1:N |
| Wedding | Photo | 1:N |
| Wedding | EmailJob | 1:N |
| Event | Task | 1:N optional |
| Event | Guest | N:N via `Guest.invitedEventIds` & `eventRsvps` |
| Event | Vendor | N:N via `Vendor.eventIds` |
| Event | Expense | 1:N optional |
| Event | Photo | 1:N optional |
| Vendor | Expense | 1:N optional |

---

# 80. Tenant Isolation Rule

Every private query must scope by `weddingId`:

```javascript
// GOOD
Task.findOne({ _id: taskId, weddingId: currentWeddingId })

// BAD
Task.findById(taskId)
```

---

# 81. Do Not Trust `weddingId` from the Client

Always derive `currentWeddingId` server-side from `Session → User → WeddingMembership`. Never trust a `weddingId` passed in request bodies or query parameters for authorization.

---

# 82. Cross-Entity Validation

Because MongoDB does not enforce foreign keys, every write referencing `eventId`, `vendorId`, or `assignedMembershipId` must verify that the referenced document exists and belongs to `currentWeddingId`.

---

# 83. Transactions

Use MongoDB transactions selectively only for multi-document atomic business operations:

1. **Create Wedding:** Insert `Wedding` + initial `ADMIN` `WeddingMembership`.
2. **Accept Member Invitation:** Insert `WeddingMembership` + mark `WeddingMemberInvitation` as `ACCEPTED`.

Bulk imports (CSV guests) and bulk `email_jobs` creation use `insertMany` with idempotency/duplicate validation rather than giant transactions.

---

# 84. Dashboard & Catering Queries

Dashboard summaries and catering headcounts are computed directly from indexed collections:

* **Events:** `count` where `weddingId` and `archivedAt = null`
* **Tasks:** `count` total and `status = COMPLETED`
* **Guests & Per-Event Catering Headcounts:** Aggregate `guests.eventRsvps` grouped by `eventId` summing `attendingCount` where `status = ATTENDING`
* **Expenses:** `SUM(amountPaise)` grouped by `category` and total
* **Vendors:** `count` active vendors + `SUM(amountPaise)` per `vendorId` for Paid vs. Balance Due

---

# 85. Pagination Strategy

* **Guests, Tasks, Expenses, Vendors:** Standard page/limit pagination.
* **Photos:** Cursor-based pagination ordered by `(createdAt DESC, _id DESC)` to handle up to 5,000+ photos per wedding smoothly.

---

# 86. Complete Index Inventory

| Collection | Indexes |
| :--- | :--- |
| `users` | `unique(emailNormalized)` |
| `sessions` | `unique(tokenHash)`, `index(userId)`, `TTL(expiresAt)` |
| `password_reset_tokens` | `unique(tokenHash)`, `index(userId)`, `TTL(expiresAt)` |
| `weddings` | `unique(website.slug)`, partial `unique(gallery.tokenHash)` for string hashes, `index(createdAt)` |
| `wedding_memberships` | `unique(userId)`, `unique(weddingId, userId)`, `index(weddingId, role)` |
| `wedding_member_invitations` | `unique(tokenHash)`, `index(weddingId, status)`, `index(emailNormalized)`, `index(expiresAt)`, partial `unique(weddingId, emailNormalized) WHERE status = PENDING` |
| `events` | `index(weddingId, startsAt)`, `index(weddingId, archivedAt)` |
| `tasks` | `index(weddingId, status)`, `index(weddingId, dueDate)`, `index(weddingId, assignedMembershipId, status)`, `index(weddingId, eventId)` |
| `guests` | `unique(invitationToken)`, `index(weddingId, rsvpStatus)`, `index(weddingId, name)`, `index(weddingId, emailNormalized)`, `index(weddingId, phoneNormalized)`, `index(weddingId, invitedEventIds)` |
| `vendors` | `index(weddingId, category)`, `index(weddingId, archivedAt)`, partial `unique(weddingId, googlePlaceId) WHERE googlePlaceId != null` |
| `expenses` | `index(weddingId, expenseDate)`, `index(weddingId, category)`, `index(weddingId, eventId)`, `index(weddingId, vendorId)` |
| `photos` | `unique(objectKey)`, `unique(uploadKey)`, `index(weddingId, status, createdAt DESC, _id DESC)`, `index(weddingId, status, eventId, createdAt DESC, _id DESC)` |
| `email_jobs` | `unique(idempotencyKey)`, `index(status, nextAttemptAt, createdAt)`, `index(weddingId, status)`, `index(batchId)`, `index(guestId)` |
| `rate_limits` | `unique(keyHash)`, `TTL(expiresAt)` |

---

# 87. Deletion Strategy Summary

| Entity | Strategy | Rationale |
| :--- | :--- | :--- |
| `User` | No deletion in V1 | Preserves creator/audit references |
| `Session` / `PasswordResetToken` / `RateLimit` | Hard delete + TTL | Ephemeral security records |
| `Wedding` | Soft delete (`deletedAt`) | Prevents catastrophic accidental data loss |
| `WeddingMembership` | Hard delete | Immediate access revocation |
| `WeddingMemberInvitation` | Status (`REVOKED` / `ACCEPTED`) | Preserves invite history |
| `Event` | Archive (`archivedAt`) | Preserves tasks, expenses, and photo references |
| `Task` | Hard delete | Leaf-level operational data |
| `Guest` | Hard delete | Invalidates invite token & cancels pending email jobs |
| `Vendor` | Archive (`archivedAt`) | Preserves historical expense references |
| `Expense` | Hard delete | Leaf-level financial record |
| `Photo` | R2 delete + `DELETED` tombstone | Prevents late confirmations from resurrecting deleted photos |
| `EmailJob` | Status + eventual cleanup | Tracks campaign delivery progress |

---

# 88. Data Validation, Enums & Tokens

* **Two Validation Layers:** **Zod** validates external API inputs at the boundary; **Mongoose** enforces schema types, required fields, enums, and indexes at persistence.
* **Readable String Enums:** Always store readable uppercase strings (`"IN_PROGRESS"`, `"ATTENDING"`) instead of magic integers.
* **Token Generation:** Always use `crypto.randomBytes()`—never `Math.random()`.
* **Token Storage:** Store SHA-256 digests for sessions, password resets, member invitations, and gallery access tokens. Store a high-entropy 32-byte `invitationToken` on `Guest` (excluded from default reads) to support stable organizer sharing links. See the gallery token section for stable gallery URL derivation.

---

# 89. Storage Key Structure & Upload Security

Recommended R2 key hierarchy:

```text
weddings/{weddingId}/covers/{randomFileId}
weddings/{weddingId}/events/{randomFileId}
weddings/{weddingId}/staging/{randomFileId}
weddings/{weddingId}/gallery/{randomFileId}
```

Never use client-supplied filenames as object keys, and always derive `{weddingId}` server-side from the authenticated session or validated gallery token.

---

# 90. Estimated Document Volumes & Document Size Safety

Expected V1 upper bounds per Wedding:

* Memberships: 5–20
* Events: 5–20
* Tasks: 50–500
* Guests: 100–1,000
* Vendors: 10–100
* Expenses: 50–1,000
* Photos: 0–5,000+
* Email Jobs: up to several thousand over the wedding lifecycle

Because all growing entities live in separate collections, MongoDB's 16 MiB per-document limit is never at risk.

---

# 91. Final Collection List & Next Step

The V1 database design is finalized around **14 collections**:

`users`, `sessions`, `password_reset_tokens`, `weddings`, `wedding_memberships`, `wedding_member_invitations`, `events`, `tasks`, `guests`, `vendors`, `expenses`, `photos`, `email_jobs`, `rate_limits`.

**Next Design Document:** **REST API Design Document** — defining exact routes, HTTP methods, Zod request/response schemas, pagination, per-event RSVP endpoints, bulk CSV import/export endpoints, staged photo upload endpoints, and error envelopes derived directly from this data model.
