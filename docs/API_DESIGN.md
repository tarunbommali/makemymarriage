# Make My Marriage
## REST API Design Document

**Version:** V1.0  
**Architecture:** Modular Monolith  
**Backend:** Next.js Route Handlers + Node.js  
**API Style:** REST  
**Authentication:** Custom server-side sessions  
**Validation:** Zod  
**Database:** MongoDB Atlas + Mongoose  
**Status:** API Design Baseline

---

# 1. Purpose

The [PRD](PRD.md) defines release scope. See [System Design](SYSTEM_DESIGN.md) for application boundaries, [Database Design](DATABASE_DESIGN.md) for persistence, and [UX Design](UX_DESIGN.md) for page routes and flows.

This document defines the complete REST API design for **Make My Marriage V1.0**.

It covers:

- API conventions, response envelopes, and error codes
- Authentication and server-side session cookies
- Authorization and wedding-level tenant isolation
- Wedding creation, settings, and aggregated dashboard APIs
- Wedding Member management and invitations (Admin-only)
- Event APIs (including optional Starter Task Templates)
- Task APIs (with client-side WhatsApp delegation support)
- Guest APIs (including Bulk CSV/Excel Import and Catering Headcount Export)
- Invitation sharing, Per-Event RSVP, manual organizer overrides, and email reminders
- Expense APIs and category summaries
- Vendor APIs (with automatic Paid vs. Balance Due aggregation) and Google Places Discovery
- Public Wedding Website and YouTube Livestream APIs
- Private Photo Gallery, staged R2 upload/download lifecycle, and QR endpoints
- Background Email Batch and Internal Vercel Cron APIs

The API layer remains thin. The general request flow is:

```text
HTTP Request
    ↓
Route Handler (Thin)
    ↓
Authentication (Session / Token / Cron Secret)
    ↓
Authorization (Role + weddingId Resolution)
    ↓
Zod Validation (Params + Query + Body)
    ↓
Service Layer
    ↓
Mongoose / External Provider
    ↓
HTTP Response
```

---

# 2. API Design Principles

## 2.1 Explicit REST APIs

Even though frontend and backend live inside the same Next.js application, major operations use explicit backend endpoints for clean boundaries, easier testing, security review, and future mobile-client compatibility.

## 2.2 Thin Route Handlers

Route handlers do not contain major business logic. They parse inputs, authenticate/authorize, validate with Zod, invoke a domain service, and return the HTTP response.

## 2.3 Wedding Context Comes From Authentication

For private APIs, **never** trust a `weddingId` supplied by the client. The backend derives `currentWeddingId` and `role` from:

```text
Session → User → Wedding Membership → Wedding
```

---

# 3. API Base Path

All application APIs use `/api` (e.g., `/api/auth/login`, `/api/events`, `/api/guests`). No `/api/v1` prefix is required initially.

---

# 4. API Surface Categories

- `/api/auth/*` — Authentication endpoints
- `/api/*` — Authenticated Wedding Member APIs
- `/api/public/*` — Unauthenticated public and token-protected Guest APIs
- `/api/internal/*` — System-only APIs such as Vercel Cron processing
- `/api/health` — Unauthenticated operational readiness check

## `GET /api/health`

Runs a MongoDB ping on every request. Returns `200` with `{ "data": { "status": "ok", "database": "connected" } }` on success. Missing, invalid, or unreachable database configuration returns `503` with `{ "error": { "code": "DATABASE_UNAVAILABLE", "message": "Database unavailable" } }`. Both responses use `Cache-Control: no-store`. The response omits connection strings, hostnames, and driver errors.

---

# 5. HTTP Method Conventions

- `GET` — Read data
- `POST` — Create a resource or trigger a domain action
- `PATCH` — Partially update a resource (`PUT` is avoided for app APIs)
- `DELETE` — Delete or archive a resource

---

# 6. Successful Response Format

### Individual Resource

```json
{
  "data": {
    "...": "..."
  }
}
```

### Paginated Collection

```json
{
  "data": [{}, {}],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 186,
    "totalPages": 10
  }
}
```

### Action Endpoint

```json
{
  "success": true
}
```

---

# 7. Error Response Format

All APIs return a consistent error envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {
      "email": "Invalid email address"
    }
  }
}
```

---

# 8. Standard Error Codes

### Generic Application Codes

`VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `RATE_LIMITED`, `UPLOAD_ERROR`, `EXTERNAL_SERVICE_ERROR`, `INTERNAL_ERROR`.

### Domain-Specific Codes

`EMAIL_ALREADY_EXISTS`, `ALREADY_HAS_WEDDING`, `LAST_ADMIN`, `GUEST_LIMIT_EXCEEDED`, `PARTY_SIZE_CHANGED`, `INVITATION_ALREADY_ACCEPTED`, `INVITATION_EMAIL_MISMATCH`.

---

# 9. HTTP Status Codes

- `200 OK` — Successful read, update, or action
- `201 Created` — Resource created
- `204 No Content` — Successful deletion where body is unnecessary
- `400 Bad Request` — Malformed or invalid input
- `401 Unauthorized` — Missing or invalid session
- `403 Forbidden` — Authenticated but insufficient role permission
- `404 Not Found` — Resource unavailable or belongs to another wedding
- `409 Conflict` — Business-state or optimistic concurrency conflict
- `429 Too Many Requests` — Rate limit exceeded
- `500 Internal Server Error` — Unexpected server error
- `502 / 503` — External provider (Resend, R2, Google Places) temporarily unavailable

---

# 10. Authentication Cookie

After signup or login, the backend sets `mmm_session` with:

- `HttpOnly`
- `Secure` (in production)
- `SameSite=Lax`
- `Path=/`

Frontend JavaScript never accesses the raw session token.

---

# 11. Signup

## `POST /api/auth/signup`

Creates a user account and authenticated session. No email verification in V1.

Signup and password reset enforce a minimum of eight characters and a maximum of 72 UTF-8 bytes before bcrypt hashing.

### Request

```json
{
  "name": "Akshay Saini",
  "email": "akshay@example.com",
  "password": "strong-password"
}
```

### Response (`201 Created`)

```json
{
  "data": {
    "user": {
      "id": "userId",
      "name": "Akshay Saini",
      "email": "akshay@example.com"
    },
    "hasWedding": false
  }
}
```

### Errors

`VALIDATION_ERROR`, `EMAIL_ALREADY_EXISTS`.

---

# 12. Login

## `POST /api/auth/login`

### Request

```json
{
  "email": "akshay@example.com",
  "password": "password"
}
```

### Response (`200 OK`)

```json
{
  "data": {
    "user": {
      "id": "userId",
      "name": "Akshay Saini",
      "email": "akshay@example.com"
    },
    "hasWedding": true
  }
}
```

Always return a generic `"Invalid email or password."` message on failure.

---

# 13. Logout

## `POST /api/auth/logout`

Requires authentication. Deletes the session from MongoDB, clears `mmm_session`, and returns `{ "success": true }`.

---

# 14. Current User

## `GET /api/auth/me`

Returns the current authenticated `user`, `membership` (`{ "role": "ADMIN" | "MANAGER" }` or `null`), and `wedding` summary (`{ "id", "brideName", "groomName", "weddingDate" }` or `null`).

---

# 15. Forgot Password

## `POST /api/auth/forgot-password`

Accepts `{ "email": "akshay@example.com" }`. Always returns `{ "success": true }` to avoid account enumeration. If the account exists, generates a hashed reset token and sends an email via Resend.

---

# 16. Reset Password

## `POST /api/auth/reset-password`

Accepts `{ "token": "raw-reset-token", "password": "new-password" }`. Returns `{ "success": true }`.

### Errors

`INVALID_TOKEN`, `TOKEN_EXPIRED`, `VALIDATION_ERROR`.

---

# 17. Wedding Creation

## `POST /api/wedding`

Authentication required. Only users without an existing `WeddingMembership` may call this endpoint.

### Request

Wedding setup sends `X-Expected-User-Id` with the authenticated account ID present when the form opened. The optional header acts as a precondition. The server derives the creator from the current session.

```json
{
  "brideName": "Princi",
  "groomName": "Akshay",
  "title": "Akshay & Princi",
  "description": "We are getting married!",
  "weddingDate": "2027-02-14",
  "timeZone": "Asia/Kolkata",
  "location": {
    "formattedAddress": "Dehradun, Uttarakhand, India",
    "city": "Dehradun",
    "state": "Uttarakhand",
    "country": "India",
    "latitude": 30.3165,
    "longitude": 78.0322,
    "googlePlaceId": "..."
  }
}
```

### Behaviour

Requires the couple's names, date, and `location.city`. Defaults the timezone to `Asia/Kolkata`. Atomically creates `Wedding` (with stable `website.slug` and disabled gallery settings) and the creator's `ADMIN` `WeddingMembership`. Phase 6 initializes the gallery token on first enablement.

### Errors

`ALREADY_HAS_WEDDING`, `VALIDATION_ERROR`, `ACCOUNT_CHANGED` (409 when the expected user ID differs from the current session).

---

# 18. Get Wedding

## `GET /api/wedding`

Authentication required. Returns the current wedding's details, location, website settings, gallery settings (excluding secret tokens/hashes), and livestream settings.

---

# 19. Update Wedding

## `PATCH /api/wedding`

Admin and Manager allowed. Partial update of wedding details and location. Existing `website.slug` remains immutable when names or wedding date change.

Wedding Settings sends an optional `expected` snapshot containing the original string values for groomName, brideName, weddingDate, timeZone, title, description, location.city and location.state. The two location keys are dotted keys in the snapshot. Empty optional fields use an empty string. If an edited field has a different saved value from both its original and proposed values, the entire update returns `409 CONFLICT`. Error details map the conflicting fields to their latest saved values. Edits to separate fields can be saved independently.

---

# 20. Wedding Dashboard

## `GET /api/dashboard`

Authentication required. This endpoint ships once the dashboard can aggregate data from feature modules. Phase 1 delivers the protected dashboard shell.

### Response

```json
{
  "data": {
    "countdown": {
      "weddingDate": "2027-02-14",
      "daysRemaining": 42
    },
    "summary": {
      "events": 6,
      "tasks": {
        "total": 48,
        "completed": 32
      },
      "guests": 186,
      "rsvps": {
        "pending": 54,
        "attending": 120,
        "notAttending": 12,
        "totalPeopleAttending": 287
      },
      "totalExpensePaise": 124500000,
      "vendors": 8
    },
    "upcomingEvents": [],
    "upcomingTasks": []
  }
}
```

---

# 21. Wedding Members

## `GET /api/members`

Admin and Manager can view all Wedding Members (`membershipId`, `user: { id, name, email }`, `role`, `joinedAt`).

---

# 22. Invite Wedding Member

## `POST /api/members/invitations`

**Admin only.** Accepts `{ "email": "rahul@example.com", "role": "MANAGER" }`. Normalizes email, checks for existing membership or pending invite, creates an expiring hashed invitation record, and sends the email immediately via Resend.

---

# 23. List Pending Member Invitations

## `GET /api/members/invitations`

**Admin only.** Lists pending invitations for the current wedding.

---

# 24. Revoke Member Invitation

## `DELETE /api/members/invitations/:invitationId`

**Admin only.** Marks the invitation `REVOKED`. To replace a pending invitation, revoke it and send a new one.

---

# 25. Get Public Member Invitation

## `GET /api/public/member-invitations/:token`

No authentication required. Returns minimal details (`email`, `role`, `wedding: { brideName, groomName, weddingDate }`, `requiresLogin`) to render the invitation acceptance page.

---

# 26. Accept Wedding Member Invitation

## `POST /api/member-invitations/:token/accept`

Authentication required. Atomically validates token, expiry, matching normalized email, and absence of existing wedding membership; creates `WeddingMembership` and marks invitation `ACCEPTED`.

### Errors

`INVALID_TOKEN`, `TOKEN_EXPIRED`, `INVITATION_ALREADY_ACCEPTED`, `ALREADY_HAS_WEDDING`, `INVITATION_EMAIL_MISMATCH`.

---

# 27. Change Member Role

## `PATCH /api/members/:membershipId`

**Admin only.** Accepts `{ "role": "ADMIN" | "MANAGER" }`. Blocks demoting the last remaining Admin (`LAST_ADMIN`).

---

# 28. Remove Wedding Member

## `DELETE /api/members/:membershipId`

**Admin only.** Immediately revokes wedding access for that user. Blocks removing the last remaining Admin (`LAST_ADMIN`).

---

# 29. Events

## `GET /api/events`

Authentication required. Query params: `includeArchived=false`, `from`, `to`. Default ordering: `startsAt ASC`.

`from` is inclusive and `to` is exclusive. Use ISO instants with explicit offsets or date-only values interpreted at the first valid instant of that day in the wedding timezone.

---

# 30. Create Event

## `POST /api/events`

Admin and Manager allowed. `name` and ISO `startsAt` (with explicit offset) are required; `endsAt` (if provided) must be strictly after `startsAt`.

### Request

```json
{
  "name": "Haldi",
  "type": "HALDI",
  "startsAt": "2027-02-12T10:30:00.000Z",
  "endsAt": "2027-02-12T14:30:00.000Z",
  "venueName": "Royal Garden",
  "address": "Dehradun",
  "mapUrl": "https://maps.google.com/...",
  "description": "Morning Haldi ceremony",
  "dressCode": "Yellow Traditional"
}
```

Event creation returns `201 Created` with the created event and `starterTasksCreated: 0`. Omit `includeStarterTasks` or set it to `false` until starter task templates ship.

---

# 31. Get Event

## `GET /api/events/:eventId`

Authentication required. Queries by `_id + currentWeddingId` (`404` if missing or cross-wedding).

Returns an `ETag` containing the quoted event revision. Edit and archive clients can send it as `If-Match` to guard against stale updates.

---

# 32. Update Event

## `PATCH /api/events/:eventId`

Partial update. Send `endsAt: null` to clear the optional end time. Archived events are read-only. Re-validates `startsAt < endsAt` after merging changes. Concurrent modifications return `409 CONFLICT`.

---

# 33. Archive Event

## `DELETE /api/events/:eventId`

Soft-archives the event (`archivedAt = now`) rather than physically deleting it, preserving task, guest, expense, and photo references. Returns `{ "success": true }`.

---

# 34. Tasks

## `GET /api/tasks`

Paginated (`page` default 1, `limit` default 20, max 100). Ordered newest first with `_id` tie-breaker.

### Query Parameters

`status`, `priority`, `eventId` (or `eventId=none`), `assignedMembershipId` (or `assignedMembershipId=none`), `mine=true|false`.

Returns task fields plus nullable `assignee` (`membershipId`, `name`, `role` — no email) and `event` (`id`, `name`, `archivedAt`) summaries.

---

# 35. Create Task

## `POST /api/tasks`

`title` required (trimmed, max 200 chars); `description` optional (max 2000); `priority` defaults to `MEDIUM`; `status` defaults to `TODO`. Validates that `assignedMembershipId` and `eventId` belong to `currentWeddingId` and are active. Sets `completedAt` automatically if created as `COMPLETED`.

Send an ISO instant with an explicit offset or a date-only `dueDate`. Date-only values are stored at the first valid instant of that day in the wedding timezone. Pass `null` to clear an optional due date, event, or assignee.

> **WhatsApp Task Delegation:** Organizers delegate tasks to non-app relatives/helpers via a client-side `https://wa.me/?text=...` link generated from task fields. No backend WhatsApp API endpoint is needed.

---

# 36. Get Task

## `GET /api/tasks/:taskId`

Authentication required. Scoped to `currentWeddingId`.

Returns an `ETag` with the quoted task revision. Edit and delete clients can send this value in `If-Match` to guard against stale changes.

---

# 37. Update Task

## `PATCH /api/tasks/:taskId`

Partial update with optimistic concurrency (`409 CONFLICT` on stale write). Automatically sets `completedAt = now` when moving to `COMPLETED`, clears `completedAt = null` when moving away, and preserves `completedAt` on metadata edits to already-completed tasks.

---

# 38. Delete Task

## `DELETE /api/tasks/:taskId`

Hard deletion. Scoped to `currentWeddingId`.

---

# 39. Guests

## `GET /api/guests`

Paginated (`page` default 1, `limit` default 20, max 100). Ordered by `name ASC, _id ASC`.

The Guest Management increment provides tenant-scoped CRUD and `search`. Ceremony assignments, invitation and RSVP filters, and sharing metadata arrive with Guest Invitations & RSVP. Standard CRUD responses expose a record revision and keep the invitation token and contact lookup fields private. Detail responses return the quoted revision as `ETag` for optional `If-Match` on update and delete.

### Query Parameters

`search` (case-insensitive literal match on name, email, phone; regex metacharacters escaped), `rsvpStatus`, `eventId`, `invitationSent=true|false`.

Returns public guest fields, `invitedEvents` summaries, and `eventRsvps[]`. Excludes `invitationToken` and internal normalized fields.

---

# 40. Create Guest

## `POST /api/guests`

### Request

```json
{
  "name": "Rajesh Sharma",
  "email": "rajesh@example.com",
  "phone": "+919876543210",
  "maxGuests": 4,
  "invitedEventIds": ["event1", "event2"],
  "notes": "Family friend"
}
```

Validates `maxGuests` (1–10000) and active `invitedEventIds`, initializes `eventRsvps[]` as `PENDING`, and generates a stable 32-byte `invitationToken` (excluded from response).

---

# 41. Bulk CSV/Excel Guest Import & Catering Export

## `POST /api/guests/import-contacts`

Admins and Managers can submit `{ "contacts": [{ "name": "Kavya Patel", "phone": "+919988776655" }] }` with 1–2,000 reviewed contacts. The browser reads Google Contacts CSV files and submits only the reviewed names and phone numbers. Each imported record starts with a guest allowance of one. The service skips numbers that already exist in the wedding or repeat within the batch, comparing digits after removing formatting. It returns `{ "data": { "imported": 1, "skippedDuplicates": 0 } }`.

## `POST /api/guests/import`

Accepts a `.csv` or `.xlsx` upload (`multipart/form-data`). Validates every row with Zod, normalizes phone/email, detects duplicates against existing guests and within the file, and inserts valid rows via `insertMany`.

### Response (`200 OK`)

```json
{
  "data": {
    "imported": 142,
    "skippedDuplicates": 8,
    "errors": [
      { "row": 15, "reason": "Invalid maxGuests" }
    ]
  }
}
```

## `GET /api/guests/export/catering`

Streams a `text/csv` download listing each guest, `maxGuests`, overall RSVP status, and **confirmed headcount per event**, plus a summary row with total catering headcounts per function.

---

# 42. Get Guest & Update Guest

## `GET /api/guests/:guestId`

The sharing increment adds `invitedEventIds` to private guest details. Per-event RSVP and email delivery metadata arrive in their respective increments.

## `PATCH /api/guests/:guestId`

Partial update of `name`, `email`, `phone`, `maxGuests`, `invitedEventIds`, `notes`. Up to 100 distinct active ceremonies in the current wedding may be assigned. New assignments start at `PENDING`. Keeps responses for retained ceremonies and preserves the `invitationToken`. Rejects reducing `maxGuests` below any existing `eventRsvps[].attendingCount`.

## `PATCH /api/guests/:guestId/rsvp` *(Organizer Manual Override)*

Allows Admins/Managers to manually record or update a guest's **per-event RSVP** when elders confirm via phone call. Validates headcounts against `maxGuests` and updates `eventRsvps[]` and derived `rsvpStatus` atomically.

---

# 43. Delete Guest

## `DELETE /api/guests/:guestId`

Hard-deletes the guest, immediately invalidating their invitation link and cancelling any `PENDING` `email_jobs` associated with that `guestId`.

---

# 44. Guest Invitation Sharing URL Policy

Generate a cryptographically random 32-byte base64url `invitationToken` on Guest creation with a unique index and `select: false`. This is the deliberate V1 exception to token hashing so organizers can repeatedly retrieve the same sharing URL for Copy Link, Email, and WhatsApp sharing. Never log the token or expose it in standard CRUD responses.

---

# 45. Get Guest Invitation Link

## `GET /api/guests/:guestId/invitation-link`

Admin/Manager only. Uses `NEXT_PUBLIC_APP_URL` (never the request `Host` header) with `Cache-Control: no-store`.

### Response

```json
{
  "data": {
    "url": "https://makemymarriage.com/invite/abc123..."
  }
}
```

Powers **Copy Link** and **Share on WhatsApp** (`wa.me`). A number stored with an international `+` prefix preselects the chat. Otherwise the organizer can choose a recipient in WhatsApp.

---

# 46. Send One Guest Invitation

## `POST /api/guests/:guestId/send-invitation`

Requires `guest.email`. Sends immediately via Resend and updates `invitationSentAt`. Returns `{ "success": true }`.

---

# 47. Send Bulk Guest Invitations

## `POST /api/guests/actions/send-invitations`

Accepts `{ "scope": "ALL_UNSENT" | "ALL_PENDING_RSVP" | "SELECTED", "guestIds?": [...] }`. Creates asynchronous `email_jobs` and returns `{ "data": { "batchId": "...", "jobsCreated": 437 } }`.

---

# 48. Send RSVP Reminder to One Guest

## `POST /api/guests/:guestId/send-reminder`

Requires `guest.email` and `rsvpStatus === "PENDING"`. Sends immediately via Resend and updates `lastReminderSentAt` and `reminderCount`.

---

# 49. Bulk RSVP Reminders

## `POST /api/guests/actions/send-reminders`

Accepts `{ "scope": "ALL_PENDING_RSVP" | "SELECTED", "guestIds?": [...] }` and queues asynchronous `email_jobs`.

---

# 50. Public Guest Invitation

## `GET /api/public/invitations/:token`

No login required. Returns `404` generic unavailable state for invalid/deleted tokens or deleted weddings. Sets `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `X-Robots-Tag: noindex`.

### Response

```json
{
  "data": {
    "guest": {
      "name": "Rajesh Sharma",
      "maxGuests": 4,
      "rsvpStatus": "PENDING",
      "eventRsvps": [
        { "eventId": "event1", "status": "PENDING", "attendingCount": null }
      ]
    },
    "wedding": {
      "brideName": "Princi",
      "groomName": "Akshay",
      "weddingDate": "2027-02-14",
      "timeZone": "Asia/Kolkata",
      "title": "Akshay & Princi",
      "location": "Dehradun, Uttarakhand, India"
    },
    "events": [
      {
        "id": "event1",
        "name": "Wedding",
        "startsAt": "...",
        "endsAt": null,
        "venueName": "...",
        "address": "...",
        "dressCode": "...",
        "description": "..."
      }
    ]
  }
}
```

Excludes other guests, internal notes, contacts, expenses, vendors, and members.

---

# 51. Submit Per-Event RSVP

## `POST /api/public/invitations/:token/rsvp`

No account required. Browser mutations use the configured app origin. Rate-limited via MongoDB HMAC counters (20/invitation/15min; 300/min globally). Token resolution and capacity validation execute before quota consumption.

### Request

```json
{
  "eventRsvps": [
    { "eventId": "haldiId", "status": "NOT_ATTENDING", "attendingCount": 0 },
    { "eventId": "weddingId", "status": "ATTENDING", "attendingCount": 3 }
  ]
}
```

### Validation & Concurrency

- Every `eventId` must identify a distinct active ceremony assigned to the household. The request may update a subset of ceremonies.
- `ATTENDING`: $1 \le \text{attendingCount} \le \text{maxGuests}$; `NOT_ATTENDING`: `0`.
- The invitation response includes `guest.revision`. Send it as a quoted `If-Match` value to detect changes since the guest loaded the invitation. The atomic write also checks the current capacity. It returns `409 CONFLICT` on a concurrent edit or `400 PARTY_SIZE_CHANGED` when a headcount exceeds the current allowance.
- Returns `{ "data": { "revision": 1, "eventRsvps": [...] } }` with the saved responses for the submitted ceremonies.

---

# 52. RSVP Summary

## `GET /api/guests/rsvp-summary`

Authentication required. Returns both overall invitation group counts and **per-event catering totals**:

```json
{
  "data": {
    "totalGuests": 186,
    "pendingInvitations": 54,
    "attendingInvitations": 120,
    "notAttendingInvitations": 12,
    "byEvent": [
      { "eventId": "...", "eventName": "Haldi", "attendingGroups": 45, "totalPeopleAttending": 112 },
      { "eventId": "...", "eventName": "Wedding", "attendingGroups": 120, "totalPeopleAttending": 287 }
    ]
  }
}
```

---

# 53. Expenses

## `GET /api/expenses`

Paginated (`page`, `limit`). Filters: `category`, `eventId`, `vendorId`, `from`, `to`. Default ordering: `expenseDate DESC`.

---

# 54. Create Expense

## `POST /api/expenses`

Accepts `title`, `amountPaise`, `currency: "INR"`, `expenseDate`, `category`, optional `eventId`, optional `vendorId`, `notes`. Validates `eventId` and `vendorId` belong to `currentWeddingId` and sets `createdByMembershipId` server-side.

---

# 55. Expense Summary

## `GET /api/expenses/summary`

Returns `{ "data": { "totalExpensePaise", "currency": "INR", "byCategory": [{ "category", "amountPaise" }] } }`.

---

# 56. Get, Update & Delete Expense

- `GET /api/expenses/:expenseId` — Scoped to `currentWeddingId`.
- `PATCH /api/expenses/:expenseId` — Partial update with cross-wedding Event/Vendor validation.
- `DELETE /api/expenses/:expenseId` — Hard deletion.

---

# 57. My Vendors (with Automatic Balance Tracking)

## `GET /api/vendors`

Paginated (`page`, `limit`). Filters: `category`, `search`, `includeArchived`.

Each vendor record includes dynamically aggregated balance fields:
- `totalAgreedCostPaise`
- `totalPaidPaise` (sum of linked expenses)
- `balanceDuePaise` (`totalAgreedCostPaise - totalPaidPaise`)

---

# 58. Create Vendor

## `POST /api/vendors`

Creates a manual vendor (`source = "MANUAL"`) with `totalAgreedCostPaise` and optional `eventIds[]`.

---

# 59. Add Discovered Vendor

## `POST /api/vendors/from-place`

Accepts `{ "googlePlaceId": "..." }`. Backend fetches trusted Place details from Google Places Details API and creates an internal `Vendor` (`source = "GOOGLE_PLACES"`).

---

# 60. Get, Update & Archive Vendor

- `GET /api/vendors/:vendorId` — Returns vendor details plus computed `totalPaidPaise` and `balanceDuePaise`.
- `PATCH /api/vendors/:vendorId` — Partial update.
- `DELETE /api/vendors/:vendorId` — Soft-archives (`archivedAt = now`) so linked expenses remain intact.

---

# 61. Vendor Discovery

## `GET /api/vendor-discovery/search`

Query params: `category`, `query`, optional `latitude`, `longitude` (defaults to `Wedding.location` coordinates). Proxies Google Places API server-side and returns minimal UI fields (`googlePlaceId`, `name`, `rating`, `ratingCount`, `address`, `latitude`, `longitude`).

---

# 62. Wedding Website Settings

- `GET /api/wedding/website` — Returns `slug`, `theme`, `isPublished`, `welcomeMessage`.
- `PATCH /api/wedding/website` — Updates `theme` (`CLASSIC`, `MINIMAL`, `MODERN`), `welcomeMessage`, `isPublished`. `slug` is read-only.

---

# 63. Public Wedding Website

## `GET /api/public/weddings/:slug`

No authentication. Returns the published wedding website payload (`brideName`, `groomName`, `title`, `description`, `weddingDate`, `coverImageUrl`, `theme`, public `events[]`, `gallery.enabled`, `livestream`). Returns `404` if unpublished or deleted. `events[]` includes only active events marked `isPublic: true` and contains guest-facing fields. Phase 5 adds `isPublic` to the authenticated event update API. The public payload exposes only the gallery availability flag and omits gallery and invitation links.

---

# 64. Livestream Settings

- `GET /api/wedding/livestream` — Returns `{ "youtubeUrl", "isEnabled" }`.
- `PATCH /api/wedding/livestream` — Validates YouTube URL format and updates/removes (`youtubeUrl: null, isEnabled: false`) the livestream.

---

# 65. Gallery Settings & QR Code

- Admins and Managers can use `GET /api/gallery/settings` and `PATCH /api/gallery/settings` to read or update `isEnabled` and `guestUploadsEnabled`. Once initialized, the stable `galleryUrl` is available to wedding members through these routes.
- `GET /api/gallery/qr` returns `{ "data": { "galleryUrl": "https://makemymarriage.com/gallery/..." } }` after gallery initialization, or `404` before initialization. Link-bearing responses use `Cache-Control: no-store` and the configured `NEXT_PUBLIC_APP_URL`.

---

# 66. Photo List for Wedding Members

## `GET /api/photos`

Cursor-paginated (`limit` default 24, max 48; `eventId` or `eventId=other` for unassigned Wedding Memories; `cursor`).

Returns only `status: "READY"` photos with 15-minute signed R2 GET URLs, `mimeType`, `sizeBytes`, `uploaderType`, `pagination: { nextCursor, total }`, and `Cache-Control: no-store`.

---

# 67. Authenticated Photo Upload Request

## `POST /api/photos/upload-url`

Rate-limited (120/member/15min; 600/wedding/15min). Accepts JPEG, PNG, WebP (`1 byte` to `10 MiB`).

Reserves a `PENDING` `Photo` record with a unique staging `uploadKey` and returns a 10-minute signed R2 PUT URL (`Content-Type` and `Content-Length` signed).

---

# 68. Confirm Authenticated Photo Upload

## `POST /api/photos`

Idempotent confirmation (valid up to 24h after PUT expiry). Verifies actual R2 length, MIME, and 16-byte format signature pinned to ETag, performs an ETag-conditional server-side R2 copy to a new final `objectKey`, and atomically transitions `PENDING → READY`.

---

# 69. Download & Delete Photo

- `GET /api/photos/:photoId/download` — Returns `{ "data": { "url": "<signed-R2-GET-with-attachment-disposition>" } }` for direct browser download.
- `DELETE /api/photos/:photoId` — Deletes the R2 object first, then tombstones MongoDB metadata (`status: "DELETED"`). Returns `{ "data": { "success": true } }`.

---

# 70. Public Gallery Endpoints

These endpoints require a valid token for an enabled gallery on an active wedding. Responses use `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `X-Robots-Tag: noindex`.

- `GET /api/public/galleries/:token` — Wedding header, `guestUploadsEnabled`, and active `events[]`.
- `GET /api/public/galleries/:token/photos` — Cursor-paginated `READY` photos.
- `POST /api/public/galleries/:token/upload-url` — Rate-limited staged PUT URL issuance (when `guestUploadsEnabled` is true).
- `POST /api/public/galleries/:token/photos` — Idempotent confirmation (`uploaderType: "GUEST"`).

---

# 71. Cover Image Uploads

`POST /api/wedding/cover/upload-url` and `POST /api/events/:eventId/cover/upload-url` follow the same direct-to-R2 pattern, followed by saving `coverImageObjectKey` via `PATCH`.

---

# 72. Bulk Email Batch Status & Retry

- `GET /api/email-batches/:batchId` — Returns aggregated job status counts (`total`, `pending`, `processing`, `sent`, `failed`, `cancelled`, `completed`) scoped to `currentWeddingId`.
- `POST /api/email-batches/:batchId/retry-failed` — Re-queues eligible `FAILED` jobs in the batch.

---

# 73. Internal Email Worker

## `POST /api/internal/jobs/email`

Called strictly by Vercel Cron with `CRON_SECRET`. Recovers stale `PROCESSING` jobs (>15m), atomically claims 25–50 `PENDING` jobs, delivers via Resend, and updates status/retries.

---

# 74. Pagination, Filtering, Sorting & Search

- **Page-Based Pagination:** Used for Guests, Tasks, Expenses, Vendors (`page`, `limit` max 100).
- **Cursor Pagination:** Used for Photos (`createdAt DESC, _id DESC`), encoding the active `eventId` filter inside an opaque cursor.
- **Filtering:** Query parameters combined with AND (no redundant status sub-routes).
- **Default Sorting:** Events (`startsAt ASC`), Tasks (`createdAt DESC`), Guests (`name ASC`), Expenses (`expenseDate DESC`), Photos (`createdAt DESC`).
- **Search:** Case-insensitive literal match (escaped regex) on Guests (`name`, `email`, `phone`) and Vendors (`name`, `contactPerson`).

---

# 75. Validation, Security, CSRF & CORS

- **Zod & ObjectId Validation:** Every body, query, and route param is validated with Zod; malformed ObjectIds return `400 VALIDATION_ERROR`.
- **Cross-Tenant Isolation:** Missing or cross-wedding resources always return `404 NOT_FOUND` (never `403`).
- **Admin Authorization:** Only Member invitation, revocation, role change, and removal require `ADMIN`.
- **Rate Limiting:** Applied to auth routes, public invitation/RSVP routes, and photo upload-url routes. Counter keys use `SECURITY_HMAC_SECRET` and follow the database design.
- **CSRF & CORS:** Strictly same-origin APIs with `SameSite=Lax` cookies and `Origin`/`Host` checks on mutations. No wildcard CORS.
- **External Provider Errors:** Mapped to generic `EXTERNAL_SERVICE_ERROR` without leaking raw provider details.
- **Safe Logging:** Never log passwords, session tokens, reset tokens, invitation tokens, gallery tokens, or R2 signed URLs.

---

# 76. Complete Endpoint Inventory

### Operations
`GET /api/health`

### Authentication
`POST /api/auth/signup` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `POST /api/auth/forgot-password` · `POST /api/auth/reset-password`

### Wedding & Dashboard
`POST /api/wedding` · `GET /api/wedding` · `PATCH /api/wedding` · `GET /api/dashboard` · `POST /api/wedding/cover/upload-url`

### Members
`GET /api/members` · `PATCH /api/members/:membershipId` · `DELETE /api/members/:membershipId` · `POST /api/members/invitations` · `GET /api/members/invitations` · `DELETE /api/members/invitations/:invitationId` · `GET /api/public/member-invitations/:token` · `POST /api/member-invitations/:token/accept`

### Events
`GET /api/events` · `POST /api/events` · `GET /api/events/:eventId` · `PATCH /api/events/:eventId` · `DELETE /api/events/:eventId` · `POST /api/events/:eventId/cover/upload-url`

### Tasks
`GET /api/tasks` · `POST /api/tasks` · `GET /api/tasks/:taskId` · `PATCH /api/tasks/:taskId` · `DELETE /api/tasks/:taskId`

### Guests & Invitations
`GET /api/guests` · `POST /api/guests` · `POST /api/guests/import` · `GET /api/guests/export/catering` · `GET /api/guests/rsvp-summary` · `GET /api/guests/:guestId` · `PATCH /api/guests/:guestId` · `PATCH /api/guests/:guestId/rsvp` · `DELETE /api/guests/:guestId` · `GET /api/guests/:guestId/invitation-link` · `POST /api/guests/:guestId/send-invitation` · `POST /api/guests/:guestId/send-reminder` · `POST /api/guests/actions/send-invitations` · `POST /api/guests/actions/send-reminders` · `GET /api/public/invitations/:token` · `POST /api/public/invitations/:token/rsvp`

### Expenses & Vendors
`GET /api/expenses` · `POST /api/expenses` · `GET /api/expenses/summary` · `GET /api/expenses/:expenseId` · `PATCH /api/expenses/:expenseId` · `DELETE /api/expenses/:expenseId` · `GET /api/vendors` · `POST /api/vendors` · `POST /api/vendors/from-place` · `GET /api/vendors/:vendorId` · `PATCH /api/vendors/:vendorId` · `DELETE /api/vendors/:vendorId` · `GET /api/vendor-discovery/search`

### Website, Livestream, Gallery & Photos
`GET /api/wedding/website` · `PATCH /api/wedding/website` · `GET /api/public/weddings/:slug` · `GET /api/wedding/livestream` · `PATCH /api/wedding/livestream` · `GET /api/gallery/settings` · `PATCH /api/gallery/settings` · `GET /api/gallery/qr` · `GET /api/photos` · `POST /api/photos/upload-url` · `POST /api/photos` · `GET /api/photos/:photoId/download` · `DELETE /api/photos/:photoId` · `GET /api/public/galleries/:token` · `GET /api/public/galleries/:token/photos` · `POST /api/public/galleries/:token/upload-url` · `POST /api/public/galleries/:token/photos`

### Email Batches & Internal
`GET /api/email-batches/:batchId` · `POST /api/email-batches/:batchId/retry-failed` · `POST /api/internal/jobs/email`

---

# 77. Authentication Matrix

| API Area | Guest | Manager | Admin |
|---|---:|---:|---:|
| Auth (`/api/auth/*`) | Public auth routes | Yes | Yes |
| Dashboard & Wedding Details | No | Full | Full |
| Events & Starter Tasks | No | Full | Full |
| Tasks | No | Full | Full |
| Guests, CSV Import & Catering Export | No | Full | Full |
| Invitations & Per-Event RSVP | Token only | Full | Full |
| Expenses & Vendors (with Balances) | No | Full | Full |
| Vendor Discovery | No | Yes | Yes |
| Published Website & Enabled Livestream | Public when published | Full | Full |
| Website, Livestream & Gallery Settings | No | Full | Full |
| Photos | Token gallery access | Full | Full |
| Wedding Members | No | Read | Full Management |

---

# 78. Application Architecture

[System Design](SYSTEM_DESIGN.md) defines the App Router layout, module boundaries, runtime, and provider integrations used by these endpoints.
