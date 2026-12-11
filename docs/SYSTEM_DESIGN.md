# Make My Marriage
## System Design

**Version:** V1.0  
**Architecture:** Modular monolith  
**Application:** Next.js 16 App Router, TypeScript, Node.js 24 LTS  
**Persistence:** MongoDB Atlas with Mongoose

## 1. Specification ownership

| Document | Owns |
| --- | --- |
| [PRD](PRD.md) | Product scope, roles, features, and release phases |
| System Design | Runtime, code boundaries, integrations, and operational behavior |
| [Database Design](DATABASE_DESIGN.md) | Collections, indexes, invariants, and data lifecycles |
| [API Design](API_DESIGN.md) | HTTP endpoints, validation, response contracts, and authorization |
| [UX Design](UX_DESIGN.md) | Page routes, interaction flows, and visual system |
| [Stitch Screens](STITCH_SCREENS.md) | Screen composition and example content within the V1 scope |
| [Configuration](CONFIGURATION.md) | Local setup, environment variables, and optional editor tooling |

Use the PRD for scope decisions and update affected contracts together when a feature changes.

## 2. Application boundaries

```text
src/
├── app/          Pages, layouts, and REST route handlers
├── modules/      Domain schemas, services, repositories, and models
├── server/       Environment, database, HTTP, auth infrastructure, and provider adapters
└── components/   Shared UI and workspace chrome
```

- App Router route groups organize authentication, onboarding, and the workspace. The actual `app/` segment inside the workspace route group gives URLs their `/app` prefix. `/app` redirects to `/app/dashboard`.
- Pages and route handlers call domain services. Services own authorization-sensitive workflows and transactions. Repositories own Mongoose queries. Each module owns its models and shares its behavior through service functions.
- Use Server Components for page composition and server reads where practical. Use Client Components for interaction and keep server infrastructure out of their import graph. Use the explicit REST contracts for browser mutations.
- Use Zod for request bodies, query strings, and route parameters, including dates and ObjectIds. Use Mongoose for persistence types and indexes. Keep client-shared schemas free of server imports.
- Use Tailwind CSS v4 with `@theme` tokens in `src/app/globals.css`, accessible UI primitives, and Lucide icons. Use ESLint through the npm lint script.

## 3. Access boundaries

| Surface | Access |
| --- | --- |
| `/`, `/docs`, `/docs/<file>.md` | Public landing page, documentation hub, and selected repository Markdown files |
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | Organizer account flows |
| `/onboarding/create-wedding` | Signed-in user without a wedding |
| `/member-invite/:token` | Valid invitation, with signed-in matching email required for acceptance |
| `/app/*` | Organizer session and current wedding membership |
| `/w/:slug` | Published site and explicitly public active events |
| `/invite/:token` | Token-scoped invitation, invited events, and per-event RSVP |
| `/gallery/:token` | Token-scoped private gallery and, when enabled, guest uploads |
| `/api/health` | Unauthenticated server and MongoDB readiness check |

Resolve the organizer context from `mmm_session` through `Session → User → WeddingMembership` server-side. Use the resulting `weddingId` in every private tenant-owned query, including linked-resource checks and aggregations. Scope the Wedding root by its `_id`. Return `404` for records outside the wedding. For guest requests, derive scope from the validated token and resource. Keep gallery and invitation links out of public website payloads.

Admin and Manager share access to the wedding's planning data. Admin-only member management includes invitations, role changes, and removals. The member settings page is Admin-only, while both roles can read the member list API. The database enforces one membership per user. Transactions protect wedding creation, invitation acceptance, and changes that could remove the final Admin.

## 4. Foundation and later integrations

| Capability | Direction |
| --- | --- |
| Database | MongoDB Atlas or a local replica set. Connect lazily, reuse the connection across requests, and allow a later retry after failed connections. `GET /api/health` performs an uncached MongoDB ping and returns a sanitized `503` when unavailable. |
| Authentication | Custom MongoDB sessions with expiring, SHA-256-digested tokens. Use `bcryptjs` for passwords, secure cookie attributes, same-origin checks on browser mutations, and MongoDB rate-limit keys keyed by `SECURITY_HMAC_SECRET`. |
| Transactional email | A server-side Resend HTTP adapter sends password resets and member invitations during Phase 1. |
| Guest email batches | Phase 3 adds MongoDB email jobs and Vercel Cron processing. |
| Vendor discovery | Phase 4 adds a server-side Google Places adapter. |
| Public website | Phase 5 adds three predefined themes, explicitly public events, and embedded YouTube livestream. |
| Media storage | Cloudflare R2 handles covers in Phase 5 and private gallery photos in Phase 6. Phase 6 guest upload uses staged direct-to-storage writes and server confirmation. |

Foundation configuration includes `MONGODB_URI`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, and `SECURITY_HMAC_SECRET`. Validate server settings at the point of use so build and health checks do not depend on unused provider credentials. Use `NEXT_PUBLIC_APP_URL` as the canonical origin when generating links.

The initial scaffold ships the landing page, documentation hub, and shared infrastructure. The build prerenders Markdown routes from an explicit list of files in `docs/`. Auth, wedding, and member workflows are subsequent Phase 1 modules. The dashboard shell precedes the cross-domain aggregate API. See the [PRD release strategy](PRD.md#16-product-release-strategy) for the full implementation order and [Configuration](CONFIGURATION.md) for setup.
